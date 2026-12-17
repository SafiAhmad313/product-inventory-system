#!/usr/bin/env node
/**
 * Creates or updates an admin account in Neon Postgres.
 * Usage:
 *   node scripts/create-admin.mjs <username> <password> "<full_name>"
 * Requires DATABASE_URL in environment (or .env).
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { neon } = require('@neondatabase/serverless');

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnv();
  const [, , rawUsername, password, fullName = 'Administrator'] = process.argv;

  if (!rawUsername || !password) {
    console.error('Usage: node scripts/create-admin.mjs <username> <password> [full_name]');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Password must be at least 8 characters long.');
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set. Add it to .env or export it in your shell.');
    process.exit(1);
  }

  const username = rawUsername.trim().toLowerCase();
  const hash = await bcrypt.hash(password, 12);
  const sql = neon(process.env.DATABASE_URL);

  const rows = await sql`
    INSERT INTO users (username, password_hash, full_name, role)
    VALUES (${username}, ${hash}, ${fullName}, 'admin')
    ON CONFLICT (username)
    DO UPDATE SET
      password_hash = EXCLUDED.password_hash,
      full_name = EXCLUDED.full_name,
      role = 'admin'
    RETURNING id, username, full_name, role
  `;

  console.log('Admin account ready:', rows[0]);
}

main().catch((err) => {
  console.error('Failed to create admin user:', err);
  process.exit(1);
});
