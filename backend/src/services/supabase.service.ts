import { createClient, SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { UserRole, UserStatus } from '@prisma/client';
import { env } from '../config/env.js';
import { SafeUser } from '../db/repository.js';

export interface SupabaseHealthStatus {
  connected: boolean;
  url: string;
  authHealthy: boolean;
  storageHealthy: boolean;
  databaseHealthy: boolean;
  buckets: string[];
  tablesDetected: string[];
  error?: string;
}

interface PublicUserRow {
  id: string;
  fullName: string;
  email: string;
  passwordHash?: string;
  emailVerifiedAt: string | null;
  status: UserStatus;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

const VALID_ROLES = new Set<string>(['USER', 'ADMIN', 'EDITOR', 'MODERATOR', 'OWNER']);
const VALID_STATUSES = new Set<string>(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']);

export function normalizeUserRole(value: unknown): UserRole {
  const upper = typeof value === 'string' ? value.toUpperCase() : 'USER';
  return (VALID_ROLES.has(upper) ? upper : 'USER') as UserRole;
}

export function normalizeUserStatus(value: unknown): UserStatus {
  const upper = typeof value === 'string' ? value.toUpperCase() : 'ACTIVE';
  return (VALID_STATUSES.has(upper) ? upper : 'ACTIVE') as UserStatus;
}

export function isSupabaseUserBanned(user: SupabaseAuthUser): boolean {
  const bannedUntil = (user as any).banned_until;
  if (!bannedUntil) return false;
  const untilMs = new Date(bannedUntil).getTime();
  return !Number.isNaN(untilMs) && untilMs > Date.now();
}

export class SupabaseService {
  private static adminClient: SupabaseClient | null = null;

  public static isConfigured(): boolean {
    const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    return Boolean(url && anonKey && serviceKey);
  }

  /**
   * Singleton server-side Supabase client initialized with Service Role Key.
   * Never expose this client or key to frontend/browser bundles.
   */
  public static getClient(): SupabaseClient | null {
    return this.getAdminClient();
  }

  public static getAdminClient(): SupabaseClient | null {
    if (this.adminClient) return this.adminClient;

    const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return null;
    }

    try {
      this.adminClient = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });
      return this.adminClient;
    } catch (err: any) {
      console.error('[SupabaseService] Admin client initialization error:', err.message);
      return null;
    }
  }

  /**
   * Fresh per-request public/anon Supabase client for user-facing auth calls
   * (signUp, signInWithPassword, resetPasswordForEmail, resend, verifyOtp, refreshSession).
   * Using a fresh non-persisting client prevents cross-request session bleeding.
   */
  public static createPublicClient(): SupabaseClient | null {
    const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
    const anonKey = env.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

    if (!url || !anonKey) {
      return null;
    }

    return createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  }

  /**
   * Fetch mirrored profile row from public.users by id or email.
   */
  public static async getPublicUserRow(id: string, email?: string): Promise<PublicUserRow | null> {
    const client = this.getAdminClient();
    if (!client) return null;

    try {
      const { data: byId } = await client
        .from('users')
        .select('id, fullName, email, emailVerifiedAt, status, role, createdAt, updatedAt')
        .eq('id', id)
        .maybeSingle();

      if (byId) return byId as PublicUserRow;

      if (email) {
        const { data: byEmail } = await client
          .from('users')
          .select('id, fullName, email, emailVerifiedAt, status, role, createdAt, updatedAt')
          .eq('email', email.toLowerCase())
          .maybeSingle();

        if (byEmail) return byEmail as PublicUserRow;
      }
    } catch (err: any) {
      console.warn('[SupabaseService] getPublicUserRow warning:', err.message);
    }

    return null;
  }

  /**
   * Convert a Supabase Auth user + optional public.users row into SafeUser.
   * Role & status are read ONLY from server-controlled app_metadata and public.users
   * (never from user-modifiable user_metadata).
   */
  public static toSafeUser(supabaseUser: SupabaseAuthUser, publicRow?: PublicUserRow | null): SafeUser {
    const appMeta = (supabaseUser.app_metadata || {}) as Record<string, any>;
    const userMeta = (supabaseUser.user_metadata || {}) as Record<string, any>;

    const email = (supabaseUser.email || publicRow?.email || '').toLowerCase();
    const fullName =
      (typeof userMeta.full_name === 'string' && userMeta.full_name.trim()) ||
      (typeof userMeta.fullName === 'string' && userMeta.fullName.trim()) ||
      (publicRow?.fullName && publicRow.fullName.trim()) ||
      (email ? email.split('@')[0] : 'Member');

    // Authoritative role: app_metadata.role > public.users.role > USER
    const role = appMeta.role
      ? normalizeUserRole(appMeta.role)
      : publicRow?.role
      ? normalizeUserRole(publicRow.role)
      : UserRole.USER;

    const emailVerified = Boolean(supabaseUser.email_confirmed_at);
    const banned = isSupabaseUserBanned(supabaseUser);

    let status: UserStatus;
    if (banned || appMeta.status === 'SUSPENDED' || publicRow?.status === 'SUSPENDED') {
      status = UserStatus.SUSPENDED;
    } else if (!emailVerified) {
      status = UserStatus.PENDING_VERIFICATION;
    } else {
      status = UserStatus.ACTIVE;
    }

    return {
      id: supabaseUser.id,
      fullName,
      email,
      emailVerified,
      status,
      role,
      createdAt: new Date(supabaseUser.created_at || publicRow?.createdAt || Date.now())
    };
  }

  /**
   * Sync a Supabase Auth user into the public.users table in Supabase Postgres.
   */
  public static async syncProfileToPublicUsers(
    supabaseUser: SupabaseAuthUser,
    overrides?: { fullName?: string; role?: UserRole; status?: UserStatus }
  ): Promise<SafeUser> {
    const client = this.getAdminClient();
    const email = (supabaseUser.email || '').toLowerCase();
    const existingRow = await this.getPublicUserRow(supabaseUser.id, email);
    const derived = this.toSafeUser(supabaseUser, existingRow);

    const finalFullName = overrides?.fullName?.trim() || derived.fullName;
    const finalRole = overrides?.role || derived.role;
    const finalStatus = overrides?.status || derived.status;
    const verifiedAt = supabaseUser.email_confirmed_at || null;

    if (client && email) {
      try {
        if (existingRow) {
          const { error: updateErr } = await client
            .from('users')
            .update({
              fullName: finalFullName,
              emailVerifiedAt: verifiedAt,
              status: finalStatus,
              role: finalRole,
              updatedAt: new Date().toISOString()
            })
            .eq('id', existingRow.id);
          if (updateErr) {
            console.error('[SupabaseService] public.users update error:', updateErr.message);
          }
        } else {
          const { error: insertErr } = await client.from('users').insert({
            id: supabaseUser.id,
            fullName: finalFullName,
            email,
            passwordHash: 'SUPABASE_AUTH_MANAGED',
            emailVerifiedAt: verifiedAt,
            status: finalStatus,
            role: finalRole,
            createdAt: supabaseUser.created_at || new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          if (insertErr) {
            console.error('[SupabaseService] public.users insert error:', insertErr.message);
          }
        }
      } catch (err: any) {
        console.warn('[SupabaseService] syncProfileToPublicUsers warning:', err.message);
      }
    }

    return {
      ...derived,
      fullName: finalFullName,
      role: finalRole,
      status: finalStatus
    };
  }

  /**
   * Ensure authoritative role & status exist in Supabase Auth app_metadata.
   */
  public static async setAuthAppMetadata(
    userId: string,
    patch: Record<string, unknown>
  ): Promise<SupabaseAuthUser | null> {
    const client = this.getAdminClient();
    if (!client) return null;

    const { data: existing, error: fetchErr } = await client.auth.admin.getUserById(userId);
    if (fetchErr || !existing?.user) return null;

    const mergedAppMeta = {
      ...(existing.user.app_metadata || {}),
      ...patch
    };

    const { data, error } = await client.auth.admin.updateUserById(userId, {
      app_metadata: mergedAppMeta
    });

    if (error) {
      console.warn('[SupabaseService] setAuthAppMetadata warning:', error.message);
      return null;
    }

    return data.user;
  }

  /**
   * Decode JWT payload (without trusting signature — Supabase getUser verifies signature)
   * to read iat for instant session revocation checks.
   */
  public static getJwtIssuedAtMs(jwt: string): number | null {
    try {
      const parts = jwt.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (typeof payload.iat === 'number') {
        return payload.iat * 1000;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * List all real Supabase Auth users merged with public.users metadata.
   */
  public static async listAllUsers(): Promise<SafeUser[]> {
    const client = this.getAdminClient();
    if (!client) return [];

    const allAuthUsers: SupabaseAuthUser[] = [];
    let page = 1;
    const perPage = 200;

    while (true) {
      const { data, error } = await client.auth.admin.listUsers({ page, perPage });
      if (error) {
        throw new Error(`Failed to list Supabase users: ${error.message}`);
      }
      const batch = data?.users || [];
      allAuthUsers.push(...batch);
      if (batch.length < perPage) break;
      page += 1;
      if (page > 20) break;
    }

    // Fetch public.users table for any additional role/name metadata
    const publicByEmail = new Map<string, PublicUserRow>();
    const publicById = new Map<string, PublicUserRow>();
    try {
      const { data: rows } = await client
        .from('users')
        .select('id, fullName, email, emailVerifiedAt, status, role, createdAt, updatedAt');
      for (const row of (rows || []) as PublicUserRow[]) {
        publicById.set(row.id, row);
        if (row.email) publicByEmail.set(row.email.toLowerCase(), row);
      }
    } catch (err: any) {
      console.warn('[SupabaseService] listAllUsers public.users read warning:', err.message);
    }

    return allAuthUsers
      .map((u) => {
        const pub = publicById.get(u.id) || (u.email ? publicByEmail.get(u.email.toLowerCase()) : undefined) || null;
        return this.toSafeUser(u, pub);
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Admin: Create a real user in Supabase Auth + public.users.
   */
  public static async adminCreateUser(input: {
    fullName: string;
    email: string;
    password: string;
    role?: UserRole;
    status?: UserStatus;
    confirmEmail?: boolean;
  }): Promise<SafeUser> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase admin client is not configured');

    const normalizedEmail = input.email.trim().toLowerCase();
    const role = normalizeUserRole(input.role || 'USER');
    const status = normalizeUserStatus(input.status || 'ACTIVE');
    const shouldConfirm = input.confirmEmail !== undefined ? input.confirmEmail : status === 'ACTIVE';

    const { data, error } = await client.auth.admin.createUser({
      email: normalizedEmail,
      password: input.password,
      email_confirm: shouldConfirm,
      ban_duration: status === 'SUSPENDED' ? '876000h' : 'none',
      user_metadata: {
        full_name: input.fullName.trim(),
        fullName: input.fullName.trim()
      },
      app_metadata: {
        role,
        status
      }
    });

    if (error || !data?.user) {
      throw new Error(error?.message || 'Failed to create user in Supabase Auth');
    }

    return this.syncProfileToPublicUsers(data.user, {
      fullName: input.fullName.trim(),
      role,
      status
    });
  }

  /**
   * Admin: Update a user's authoritative role in Supabase Auth app_metadata + public.users.
   */
  public static async adminUpdateUserRole(userId: string, role: UserRole): Promise<SafeUser | null> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase admin client is not configured');

    const normalizedRole = normalizeUserRole(role);
    const updatedUser = await this.setAuthAppMetadata(userId, { role: normalizedRole });
    if (!updatedUser) return null;

    return this.syncProfileToPublicUsers(updatedUser, { role: normalizedRole });
  }

  /**
   * Admin: Suspend, activate, or mark user pending in Supabase Auth + public.users.
   */
  public static async adminUpdateUserStatus(userId: string, status: UserStatus): Promise<SafeUser | null> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase admin client is not configured');

    const normalizedStatus = normalizeUserStatus(status);
    const { data: existing, error: getErr } = await client.auth.admin.getUserById(userId);
    if (getErr || !existing?.user) return null;

    const appMeta: Record<string, any> = {
      ...(existing.user.app_metadata || {}),
      status: normalizedStatus
    };

    if (normalizedStatus === 'SUSPENDED') {
      appMeta.sessionRevokedAt = Date.now();
    }

    const updatePayload: any = {
      app_metadata: appMeta,
      ban_duration: normalizedStatus === 'SUSPENDED' ? '876000h' : 'none'
    };

    if (normalizedStatus === 'ACTIVE' && !existing.user.email_confirmed_at) {
      updatePayload.email_confirm = true;
    }

    const { data, error } = await client.auth.admin.updateUserById(userId, updatePayload);
    if (error || !data?.user) {
      throw new Error(error?.message || 'Failed to update user status');
    }

    return this.syncProfileToPublicUsers(data.user, { status: normalizedStatus });
  }

  /**
   * Admin: Instantly revoke all active sessions for a user.
   */
  public static async adminRevokeUserSessions(userId: string): Promise<boolean> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase admin client is not configured');

    const updated = await this.setAuthAppMetadata(userId, {
      sessionRevokedAt: Date.now()
    });

    return Boolean(updated);
  }

  /**
   * Admin: Permanently delete a user from Supabase Auth and public.users.
   */
  public static async adminDeleteUser(userId: string): Promise<boolean> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase admin client is not configured');

    const { data: existing } = await client.auth.admin.getUserById(userId);
    const email = existing?.user?.email?.toLowerCase();

    const { error } = await client.auth.admin.deleteUser(userId);
    if (error) {
      if (error.message.toLowerCase().includes('not found')) return false;
      throw new Error(`Failed to delete user: ${error.message}`);
    }

    try {
      await client.from('users').delete().eq('id', userId);
      if (email) {
        await client.from('users').delete().eq('email', email);
      }
    } catch (err: any) {
      console.warn('[SupabaseService] adminDeleteUser public.users cleanup warning:', err.message);
    }

    return true;
  }

  /**
   * Health and connectivity diagnostics for Supabase services
   */
  public static async checkHealth(): Promise<SupabaseHealthStatus> {
    const client = this.getAdminClient();
    const url = env.SUPABASE_URL || process.env.SUPABASE_URL || '';

    if (!client) {
      return {
        connected: false,
        url,
        authHealthy: false,
        storageHealthy: false,
        databaseHealthy: false,
        buckets: [],
        tablesDetected: [],
        error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured'
      };
    }

    let authHealthy = false;
    let storageHealthy = false;
    let databaseHealthy = false;
    const buckets: string[] = [];
    const tablesDetected: string[] = [];

    // 1. Check Auth (GoTrue)
    try {
      const { data, error } = await client.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (!error && data) {
        authHealthy = true;
      }
    } catch (e: any) {
      console.warn('[SupabaseService] Auth health check warning:', e.message);
    }

    // 2. Check Storage
    try {
      const { data, error } = await client.storage.listBuckets();
      if (!error && Array.isArray(data)) {
        storageHealthy = true;
        data.forEach((b) => buckets.push(b.name));
      }
    } catch (e: any) {
      console.warn('[SupabaseService] Storage health check warning:', e.message);
    }

    // 3. Check PostgREST Database Endpoint
    try {
      const apiKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
      const res = await fetch(`${url}/rest/v1/`, {
        headers: {
          apikey: apiKey || '',
          Authorization: `Bearer ${apiKey}`
        }
      });
      if (res.ok) {
        databaseHealthy = true;
        const schema = (await res.json().catch(() => null)) as any;
        if (schema && schema.paths) {
          Object.keys(schema.paths).forEach((p) => {
            if (p !== '/' && !p.startsWith('/rpc/')) {
              tablesDetected.push(p.replace('/', ''));
            }
          });
        }
      }
    } catch (e: any) {
      console.warn('[SupabaseService] Database health check warning:', e.message);
    }

    return {
      connected: authHealthy || storageHealthy || databaseHealthy,
      url,
      authHealthy,
      storageHealthy,
      databaseHealthy,
      buckets,
      tablesDetected
    };
  }

  /**
   * Provision standard OTT ecosystem storage buckets in Supabase
   */
  public static async ensureStorageBuckets(): Promise<{ created: string[]; existing: string[] }> {
    const client = this.getAdminClient();
    if (!client) throw new Error('Supabase client not initialized');

    const requiredBuckets = [
      { name: 'media-originals', public: false },
      { name: 'media-transcoded', public: true },
      { name: 'media-artwork', public: true }
    ];

    const { data: currentBuckets, error: listError } = await client.storage.listBuckets();
    if (listError) throw listError;

    const existingNames = new Set((currentBuckets || []).map((b) => b.name));
    const created: string[] = [];
    const existing: string[] = [];

    for (const b of requiredBuckets) {
      if (existingNames.has(b.name)) {
        existing.push(b.name);
      } else {
        const { error } = await client.storage.createBucket(b.name, {
          public: b.public,
          fileSizeLimit: 50 * 1024 * 1024 // 50MB
        });
        if (!error) {
          created.push(b.name);
        } else {
          console.warn(`[SupabaseService] Failed to create bucket ${b.name}:`, error.message);
        }
      }
    }

    return { created, existing };
  }
}
