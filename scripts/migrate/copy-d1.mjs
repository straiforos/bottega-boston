#!/usr/bin/env node
/**
 * Exports the source D1 database and replaces the destination contents.
 *
 * Env:
 *   SOURCE_CLOUDFLARE_API_TOKEN, SOURCE_CLOUDFLARE_ACCOUNT_ID
 *   DEST_CLOUDFLARE_API_TOKEN, DEST_CLOUDFLARE_ACCOUNT_ID
 * Optional: D1_NAME (bottega), D1_DUMP (path)
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config, requireConfig } from './cf-api.mjs';
import { parseJsonOutput, wrangler } from './wrangler-cmd.mjs';

requireConfig(['sourceApiToken', 'sourceAccountId', 'destApiToken', 'destAccountId']);

const dumpPath = config.d1Dump || join(mkdtempSync(join(tmpdir(), 'bottega-d1-')), 'bottega.sql');
const sourceEnv = {
  ...process.env,
  CLOUDFLARE_API_TOKEN: config.sourceApiToken,
  CLOUDFLARE_ACCOUNT_ID: config.sourceAccountId,
};
const destEnv = {
  ...process.env,
  CLOUDFLARE_API_TOKEN: config.destApiToken,
  CLOUDFLARE_ACCOUNT_ID: config.destAccountId,
};

function sanitizeDump(sql) {
  return sql
    .replace(/^\s*BEGIN TRANSACTION;?\s*$/gim, '')
    .replace(/^\s*COMMIT;?\s*$/gim, '')
    .replace(/CREATE TABLE(?: IF NOT EXISTS)?\s+_cf_KV[\s\S]*?;/gi, '')
    .replace(/INSERT INTO\s+_cf_KV[\s\S]*?;/gi, '');
}

function tableNames(payload) {
  const blocks = Array.isArray(payload) ? payload : [payload];
  return blocks
    .flatMap((block) => block.results ?? [])
    .map((row) => row.name)
    .filter((name) => name && name !== '_cf_KV' && !String(name).startsWith('sqlite_'));
}

console.log(`Exporting source D1 ${config.d1Name}`);
await wrangler(
  ['d1', 'export', config.d1Name, '--remote', '--skip-confirmation', `--output=${dumpPath}`],
  sourceEnv,
);
writeFileSync(dumpPath, sanitizeDump(readFileSync(dumpPath, 'utf8')));

const listed = await wrangler(
  [
    'd1',
    'execute',
    config.d1Name,
    '--remote',
    '--json',
    '--command',
    "SELECT name FROM sqlite_schema WHERE type='table'",
  ],
  destEnv,
);
const tables = tableNames(parseJsonOutput(listed.stdout));
if (tables.length) {
  const drops = ['PRAGMA foreign_keys = OFF;', ...tables.map((name) => `DROP TABLE IF EXISTS "${name}";`)].join(
    '\n',
  );
  const dropPath = `${dumpPath}.drop.sql`;
  writeFileSync(dropPath, drops);
  console.log(`Dropping ${tables.length} destination table(s) before import`);
  await wrangler(['d1', 'execute', config.d1Name, '--remote', '--yes', `--file=${dropPath}`], destEnv);
}

console.log(`Importing dump into destination D1 ${config.d1Name}`);
await wrangler(['d1', 'execute', config.d1Name, '--remote', '--yes', `--file=${dumpPath}`], destEnv);
console.log('D1 copy complete');
