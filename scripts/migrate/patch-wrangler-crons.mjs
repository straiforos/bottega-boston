#!/usr/bin/env node
/**
 * Turns destination Worker crons off during prepare/cutover, or restores them.
 *
 * Env: WRANGLER_CRONS=off|on
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const mode = (process.env.WRANGLER_CRONS ?? '').trim();
if (mode !== 'off' && mode !== 'on') {
  console.error('WRANGLER_CRONS must be off or on');
  process.exit(1);
}

const source = JSON.parse(readFileSync(join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const crons = mode === 'off' ? [] : (source.triggers?.crons ?? []);

for (const relative of ['wrangler.ci.json', 'dist/server/wrangler.json']) {
  const path = join(root, relative);
  if (!existsSync(path)) continue;
  const config = JSON.parse(readFileSync(path, 'utf8'));
  config.triggers = { ...(config.triggers ?? {}), crons };
  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`Set ${relative} crons=${JSON.stringify(crons)}`);
}
