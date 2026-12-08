/**
 * Utility to assign a real RBAC role (OWNER | ADMIN | EDITOR | MODERATOR | USER)
 * to a real Supabase Auth user by email.
 *
 * Usage:
 *   node backend/scripts/set-role.mjs user@example.com OWNER
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '..', '.env');
const envText = fs.readFileSync(envPath, 'utf8');
const getEnv = (key) => {
  const m = envText.match(new RegExp(`^${key}="?([^"\\r\\n]+)"?`, 'm'));
  return m ? m[1] : process.env[key] || '';
};

const email = (process.argv[2] || '').trim().toLowerCase();
const role = (process.argv[3] || '').trim().toUpperCase();
const VALID_ROLES = ['USER', 'MODERATOR', 'EDITOR', 'ADMIN', 'OWNER'];

if (!email || !VALID_ROLES.includes(role)) {
  console.error('Usage: node backend/scripts/set-role.mjs <email> <USER|MODERATOR|EDITOR|ADMIN|OWNER>');
  process.exit(1);
}

const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false }
});

const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
if (error) {
  console.error('Failed to list Supabase users:', error.message);
  process.exit(1);
}

const user = (data?.users || []).find((u) => (u.email || '').toLowerCase() === email);
if (!user) {
  console.error(`No Supabase Auth user found with email: ${email}`);
  process.exit(1);
}

const { error: updErr } = await supabase.auth.admin.updateUserById(user.id, {
  app_metadata: {
    ...(user.app_metadata || {}),
    role
  }
});

if (updErr) {
  console.error('Failed to update Supabase app_metadata:', updErr.message);
  process.exit(1);
}

await supabase
  .from('users')
  .update({ role, updatedAt: new Date().toISOString() })
  .eq('email', email);

console.log(`Successfully updated ${email} (${user.id}) to role: ${role}`);
