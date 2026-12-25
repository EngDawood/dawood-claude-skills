export const TABLES = [
  `CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, label TEXT, identity TEXT UNIQUE,
    credentials TEXT NOT NULL, enabled INTEGER NOT NULL, status TEXT NOT NULL, last_error TEXT,
    checked_at TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS keys (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, token TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
    masked TEXT NOT NULL, enabled INTEGER NOT NULL, access TEXT NOT NULL, expires_at TEXT,
    created_at TEXT NOT NULL, last_used_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS key_accounts (
    key_id TEXT NOT NULL, account_id TEXT NOT NULL, position INTEGER NOT NULL,
    PRIMARY KEY (key_id, account_id))`,
  `CREATE TABLE IF NOT EXISTS usage (
    day TEXT NOT NULL, key_id TEXT NOT NULL, account_id TEXT NOT NULL, tool TEXT NOT NULL,
    ok INTEGER NOT NULL, errors INTEGER NOT NULL,
    PRIMARY KEY (day, key_id, account_id, tool))`,
  `CREATE TABLE IF NOT EXISTS login_codes (
    id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, email TEXT NOT NULL, ip TEXT NOT NULL,
    attempts INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, subject TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS public_tools (name TEXT PRIMARY KEY)`,
];
