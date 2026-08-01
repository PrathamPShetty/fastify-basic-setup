import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Load .env.test into process.env before any app module (config/env.ts) is imported.
const envFile = readFileSync(resolve(import.meta.dirname, '../.env.test'), 'utf8');

for (const line of envFile.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  const value = trimmed.slice(eq + 1).trim();
  process.env[key] = value;
}

process.env.NODE_ENV = 'test';
