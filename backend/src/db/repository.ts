import { User, Session, EmailVerificationToken, PasswordResetToken, UserStatus, UserRole } from '@prisma/client';
import { prisma } from './prisma.js';
import { env } from '../config/env.js';

export interface ViewerProfile {
  id: string;
  name: string;
  avatarId: string;
  isKids: boolean;
  maturityRating: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  language: 'en' | 'hi';
}

export interface PlaybackPreferences {
  quality: 'auto' | '4k' | '1080p' | '720p' | 'data-saver';
  audio: 'original' | 'hi' | 'en';
  subtitles: 'off' | 'en' | 'hi';
  subtitleSize: 'small' | 'medium' | 'large';
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  skipIntro: boolean;
}

export interface NotificationPreferences {
  newReleases: boolean;
  recommendations: boolean;
  watchlistUpdates: boolean;
  securityAlerts: boolean;
}

export interface UserPreferences {
  avatarId: string;
  bio: string;
  handle: string;
  displayLanguage: 'en' | 'hi';
  maturityRating: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  kidsMode: boolean;
  favoriteGenres: string[];
  profiles: ViewerProfile[];
  activeProfileId: string;
  myListIds: string[];
  playback: PlaybackPreferences;
  notifications: NotificationPreferences;
}

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  status: UserStatus;
  role: UserRole;
  createdAt: Date;
  preferences?: UserPreferences;
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
    status: user.status,
    role: user.role,
    createdAt: user.createdAt
  };
}

export interface IAuthRepository {
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  createUserWithVerificationToken(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<{ user: User; token: EmailVerificationToken }>;
  createSession(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<Session>;
  findSessionByTokenHash(tokenHash: string): Promise<(Session & { user: User }) | null>;
  updateSessionActivity(sessionId: string): Promise<void>;
  deleteSession(tokenHash: string): Promise<boolean>;
  deleteAllUserSessions(userId: string): Promise<number>;
  findVerificationToken(tokenHash: string): Promise<EmailVerificationToken | null>;
  verifyEmail(tokenId: string, userId: string): Promise<void>;
  createPasswordResetToken(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetToken>;
  findPasswordResetToken(tokenHash: string): Promise<(PasswordResetToken & { user: User }) | null>;
  resetPasswordAndRevokeSessions(tokenId: string, userId: string, passwordHash: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: UserRole): Promise<User | null>;
  updateUserStatus(userId: string, status: UserStatus): Promise<User | null>;
  updateUserProfile(userId: string, data: { fullName: string }): Promise<User | null>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  deleteUser(userId: string): Promise<boolean>;
  createUserDirect(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    status: UserStatus;
  }): Promise<User>;
}

/**
 * Production PostgreSQL Implementation with Prisma ORM and Atomic Transactions
 */
export class PrismaAuthRepository implements IAuthRepository {
  async findUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email }
    });
  }

  async findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id }
    });
  }

  async createUserWithVerificationToken(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<{ user: User; token: EmailVerificationToken }> {
    // Atomic Database Transaction
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          passwordHash: data.passwordHash,
          status: UserStatus.PENDING_VERIFICATION,
          role: UserRole.USER
        }
      });

      const token = await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: data.tokenHash,
          expiresAt: data.expiresAt
        }
      });

      return { user, token };
    });
  }

  async createSession(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<Session> {
    return prisma.session.create({
      data: {
        userId: data.userId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        lastActivityAt: new Date()
      }
    });
  }

  async findSessionByTokenHash(tokenHash: string): Promise<(Session & { user: User }) | null> {
    return prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true }
    });
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    await prisma.session.update({
      where: { id: sessionId },
      data: { lastActivityAt: new Date() }
    });
  }

  async deleteSession(tokenHash: string): Promise<boolean> {
    try {
      await prisma.session.delete({
        where: { tokenHash }
      });
      return true;
    } catch {
      return false;
    }
  }

  async deleteAllUserSessions(userId: string): Promise<number> {
    const result = await prisma.session.deleteMany({
      where: { userId }
    });
    return result.count;
  }

  async findVerificationToken(tokenHash: string): Promise<EmailVerificationToken | null> {
    return prisma.emailVerificationToken.findUnique({
      where: { tokenHash }
    });
  }

  async verifyEmail(tokenId: string, userId: string): Promise<void> {
    // Atomic Database Transaction: marks token used and activates user
    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.update({
        where: { id: tokenId },
        data: { usedAt: new Date() }
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          emailVerifiedAt: new Date(),
          status: UserStatus.ACTIVE
        }
      });
    });
  }

  async createPasswordResetToken(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetToken> {
    return prisma.passwordResetToken.create({
      data: {
        userId: data.userId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt
      }
    });
  }

  async findPasswordResetToken(tokenHash: string): Promise<(PasswordResetToken & { user: User }) | null> {
    return prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true }
    });
  }

  async resetPasswordAndRevokeSessions(
    tokenId: string,
    userId: string,
    passwordHash: string
  ): Promise<void> {
    // Atomic Database Transaction:
    // 1. Updates password hash
    // 2. Marks reset token as used
    // 3. Revokes ALL active sessions for this user
    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.update({
        where: { id: tokenId },
        data: { usedAt: new Date() }
      });

      await tx.user.update({
        where: { id: userId },
        data: { passwordHash }
      });

      await tx.session.deleteMany({
        where: { userId }
      });
    });
  }

  async getAllUsers(): Promise<User[]> {
    return prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  async updateUserRole(userId: string, role: UserRole): Promise<User | null> {
    return prisma.user.update({
      where: { id: userId },
      data: { role }
    });
  }

  async updateUserStatus(userId: string, status: UserStatus): Promise<User | null> {
    return prisma.user.update({
      where: { id: userId },
      data: { status }
    });
  }

  async updateUserProfile(userId: string, data: { fullName: string }): Promise<User | null> {
    return prisma.user.update({
      where: { id: userId },
      data: { fullName: data.fullName }
    });
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash }
    });
  }

  async deleteUser(userId: string): Promise<boolean> {
    try {
      await prisma.user.delete({ where: { id: userId } });
      return true;
    } catch {
      return false;
    }
  }

  async createUserDirect(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    status: UserStatus;
  }): Promise<User> {
    return prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        status: data.status,
        emailVerifiedAt: data.status === UserStatus.ACTIVE ? new Date() : null
      }
    });
  }
}

/**
 * In-Memory Database Implementation for Isolated Automated Testing
 * Matches the exact behavior, unique constraints, cascading deletes, and transactions.
 */
export class InMemoryAuthRepository implements IAuthRepository {
  private users = new Map<string, User>();
  private sessions = new Map<string, Session>();
  private verificationTokens = new Map<string, EmailVerificationToken>();
  private resetTokens = new Map<string, PasswordResetToken>();

  constructor() {
    if (env.NODE_ENV !== 'test') {
      this.seedDefaultAccounts();
    }
  }

  seedDefaultAccounts(): void {
    const now = new Date();
    // Default demo user: demo@theoldverse.tv / Password123!
    const demoUser: User = {
      id: 'usr_demo_user',
      fullName: 'TheOldverse Demo User',
      email: 'demo@theoldverse.tv',
      passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$NktpQRh/D0bBrxxtp5YpNw$XYI7BJ7zcmOyyRL5gdsW62xgEkkEEIKFRR5+5B3+osg',
      emailVerifiedAt: now,
      status: UserStatus.ACTIVE,
      role: UserRole.USER,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(demoUser.id, demoUser);

    // Default admin user: admin@theoldverse.tv / Admin123!@#
    const adminUser: User = {
      id: 'usr_admin_user',
      fullName: 'TheOldverse Administrator',
      email: 'admin@theoldverse.tv',
      passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$eeHi/7MKpGIq/uNprC42ww$ZSRwwqMEL7If68HWzx+K9hfAHNjIxH07FR+AHmWoauU',
      emailVerifiedAt: now,
      status: UserStatus.ACTIVE,
      role: UserRole.ADMIN,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(adminUser.id, adminUser);
  }

  clear(): void {
    this.users.clear();
    this.sessions.clear();
    this.verificationTokens.clear();
    this.resetTokens.clear();
  }

  async findUserByEmail(email: string): Promise<User | null> {
    for (const u of this.users.values()) {
      if (u.email === email) return { ...u };
    }
    return null;
  }

  async findUserById(id: string): Promise<User | null> {
    const u = this.users.get(id);
    return u ? { ...u } : null;
  }

  async createUserWithVerificationToken(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<{ user: User; token: EmailVerificationToken }> {
    // Unique email check (matches PostgreSQL UNIQUE constraint)
    for (const u of this.users.values()) {
      if (u.email === data.email) {
        const err: any = new Error('Unique constraint failed on the fields: (`email`)');
        err.code = 'P2002';
        throw err;
      }
    }

    const userId = 'usr_' + Math.random().toString(36).substring(2, 11);
    const tokenId = 'evt_' + Math.random().toString(36).substring(2, 11);
    const now = new Date();

    const user: User = {
      id: userId,
      fullName: data.fullName,
      email: data.email,
      passwordHash: data.passwordHash,
      emailVerifiedAt: null,
      status: UserStatus.PENDING_VERIFICATION,
      role: UserRole.USER,
      createdAt: now,
      updatedAt: now
    };

    const token: EmailVerificationToken = {
      id: tokenId,
      userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      usedAt: null,
      createdAt: now
    };

    this.users.set(userId, user);
    this.verificationTokens.set(tokenId, token);

    return { user: { ...user }, token: { ...token } };
  }

  async createSession(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<Session> {
    const id = 'ses_' + Math.random().toString(36).substring(2, 11);
    const now = new Date();
    const session: Session = {
      id,
      userId: data.userId,
      tokenHash: data.tokenHash,
      ipAddress: null,
      userAgent: null,
      expiresAt: data.expiresAt,
      createdAt: now,
      lastActivityAt: now
    };
    this.sessions.set(id, session);
    return { ...session };
  }

  async findSessionByTokenHash(tokenHash: string): Promise<(Session & { user: User }) | null> {
    for (const s of this.sessions.values()) {
      if (s.tokenHash === tokenHash) {
        const user = this.users.get(s.userId);
        if (user) {
          return Object.assign(s, { user });
        }
      }
    }
    return null;
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s) {
      s.lastActivityAt = new Date();
    }
  }

  async deleteSession(tokenHash: string): Promise<boolean> {
    for (const [id, s] of this.sessions.entries()) {
      if (s.tokenHash === tokenHash) {
        this.sessions.delete(id);
        return true;
      }
    }
    return false;
  }

  async deleteAllUserSessions(userId: string): Promise<number> {
    let count = 0;
    for (const [id, s] of this.sessions.entries()) {
      if (s.userId === userId) {
        this.sessions.delete(id);
        count++;
      }
    }
    return count;
  }

  async findVerificationToken(tokenHash: string): Promise<EmailVerificationToken | null> {
    for (const t of this.verificationTokens.values()) {
      if (t.tokenHash === tokenHash) return t;
    }
    return null;
  }

  async verifyEmail(tokenId: string, userId: string): Promise<void> {
    const token = this.verificationTokens.get(tokenId);
    const user = this.users.get(userId);
    if (!token || !user) throw new Error('Token or user not found');

    token.usedAt = new Date();
    user.emailVerifiedAt = new Date();
    user.status = UserStatus.ACTIVE;
    user.updatedAt = new Date();
  }

  async createPasswordResetToken(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetToken> {
    const id = 'prt_' + Math.random().toString(36).substring(2, 11);
    const now = new Date();
    const token: PasswordResetToken = {
      id,
      userId: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      usedAt: null,
      createdAt: now
    };
    this.resetTokens.set(id, token);
    return { ...token };
  }

  async findPasswordResetToken(tokenHash: string): Promise<(PasswordResetToken & { user: User }) | null> {
    for (const t of this.resetTokens.values()) {
      if (t.tokenHash === tokenHash) {
        const user = this.users.get(t.userId);
        if (user) {
          return { ...t, user: { ...user } };
        }
      }
    }
    return null;
  }

  async resetPasswordAndRevokeSessions(
    tokenId: string,
    userId: string,
    passwordHash: string
  ): Promise<void> {
    const token = this.resetTokens.get(tokenId);
    const user = this.users.get(userId);
    if (!token || !user) throw new Error('Token or user not found');

    token.usedAt = new Date();
    user.passwordHash = passwordHash;
    user.updatedAt = new Date();

    // Revoke all sessions for this user
    for (const [id, s] of this.sessions.entries()) {
      if (s.userId === userId) {
        this.sessions.delete(id);
      }
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).map((u) => ({ ...u }));
  }

  async updateUserRole(userId: string, role: UserRole): Promise<User | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    user.role = role;
    user.updatedAt = new Date();
    return { ...user };
  }

  async updateUserStatus(userId: string, status: UserStatus): Promise<User | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    user.status = status;
    user.updatedAt = new Date();
    return { ...user };
  }

  async updateUserProfile(userId: string, data: { fullName: string }): Promise<User | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    user.fullName = data.fullName;
    user.updatedAt = new Date();
    return { ...user };
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      user.passwordHash = passwordHash;
      user.updatedAt = new Date();
    }
  }

  async deleteUser(userId: string): Promise<boolean> {
    if (!this.users.has(userId)) return false;
    this.users.delete(userId);
    for (const [id, s] of this.sessions.entries()) {
      if (s.userId === userId) {
        this.sessions.delete(id);
      }
    }
    return true;
  }

  async createUserDirect(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    status: UserStatus;
  }): Promise<User> {
    for (const u of this.users.values()) {
      if (u.email === data.email) {
        const err: any = new Error('Unique constraint failed on the fields: (`email`)');
        err.code = 'P2002';
        throw err;
      }
    }
    const id = 'usr_' + Math.random().toString(36).substring(2, 11);
    const now = new Date();
    const user: User = {
      id,
      fullName: data.fullName,
      email: data.email,
      passwordHash: data.passwordHash,
      emailVerifiedAt: data.status === UserStatus.ACTIVE ? now : null,
      status: data.status,
      role: data.role,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(id, user);
    return { ...user };
  }
}

// Global Repository Factory
let currentRepository: IAuthRepository =
  env.USE_IN_MEMORY_DB || env.NODE_ENV === 'test'
    ? new InMemoryAuthRepository()
    : new PrismaAuthRepository();

export function getAuthRepository(): IAuthRepository {
  return currentRepository;
}

export function setAuthRepository(repo: IAuthRepository): void {
  currentRepository = repo;
}
