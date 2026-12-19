#!/usr/bin/env node
/**
 * Imports existing Cloudflare resources into empty OpenTofu state.
 *
 * Needed on the first dest-account deploy: prepare already created D1, R2,
 * zone settings, and custom domains, but dest bottega-tfstate has no state.
 *
 * Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
 * Optional: ZONE_NAME, D1_NAME, R2_BUCKET, WORKER_NAME
 */
import { spawnSync } from 'node:child_process';
import { cf, config, findZone, requireConfig } from './migrate/cf-api.mjs';

requireConfig(['apiToken', 'accountId']);

const tofuDir = new URL('../infra/cloudflare', import.meta.url);

function tofu(args) {
  return spawnSync('tofu', args, {
    cwd: tofuDir,
    encoding: 'utf8',
    env: process.env,
  });
}

function stateAddresses() {
  const listed = tofu(['state', 'list']);
  if (listed.status !== 0) {
    const text = `${listed.stderr || listed.stdout || ''}`.trim();
    if (/No state file was found|No stored state was found/i.test(text)) return new Set();
    throw new Error(`tofu state list failed: ${text}`);
  }
  return new Set(
    listed.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  );
}

function importResource(address, ids) {
  const known = stateAddresses();
  if (known.has(address)) {
    console.log(`${address} already in state`);
    return;
  }
  const errors = [];
  for (const id of ids) {
    const result = tofu(['import', '-input=false', address, id]);
    if (result.status === 0) {
      console.log(`Imported ${address} (${id})`);
      return;
    }
    errors.push(`${id}: ${(result.stderr || result.stdout || '').trim()}`);
  }
  throw new Error(`Could not import ${address}\n${errors.join('\n')}`);
}

const zone = await findZone(cf, config.zoneName, config.accountId);
if (!zone) {
  console.error(`Zone ${config.zoneName} not found on account ${config.accountId}`);
  process.exit(1);
}

const databases = await cf(`/accounts/${config.accountId}/d1/database`);
const database = (Array.isArray(databases) ? databases : []).find((row) => row.name === config.d1Name);
if (!database?.uuid) {
  console.error(`D1 database ${config.d1Name} not found`);
  process.exit(1);
}

importResource('cloudflare_d1_database.bottega', [`${config.accountId}/${database.uuid}`]);
importResource('cloudflare_r2_bucket.media', [
  `${config.accountId}/${config.r2Bucket}/default`,
  `${config.accountId}/${config.r2Bucket}/`,
  `${config.accountId}/${config.r2Bucket}`,
]);
importResource('cloudflare_zone_setting.always_use_https', [`${zone.id}/always_use_https`]);

const domains = await cf(`/accounts/${config.accountId}/workers/domains`);
const attached = Array.isArray(domains) ? domains : [];
for (const [address, hostname] of [
  ['cloudflare_workers_custom_domain.apex[0]', config.zoneName],
  ['cloudflare_workers_custom_domain.www[0]', `www.${config.zoneName}`],
]) {
  const domain = attached.find((row) => row.hostname === hostname);
  if (!domain?.id) {
    console.log(`No Workers custom domain for ${hostname}; apply will attach it`);
    continue;
  }
  importResource(address, [`${config.accountId}/${domain.id}`]);
}
