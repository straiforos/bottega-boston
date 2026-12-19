#!/usr/bin/env node
/**
 * Deletes source Worker, D1, and R2 after the destination account is live.
 *
 * Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CLEANUP_CONFIRM=bottega.boston
 */
import { config, requireConfig } from './cf-api.mjs';
import { wrangler } from './wrangler-cmd.mjs';

requireConfig(['apiToken', 'accountId']);
if (config.cleanupConfirm !== config.zoneName) {
  console.error(`Refusing cleanup: set CLEANUP_CONFIRM=${config.zoneName}`);
  process.exit(1);
}

async function ignoreMissing(label, fn) {
  try {
    await fn();
    console.log(label);
  } catch (err) {
    console.warn(`${label} skipped: ${err.message}`);
  }
}

await ignoreMissing(`Deleted source Worker ${config.workerName}`, () =>
  wrangler(['delete', '--name', config.workerName, '--force']),
);
await ignoreMissing(`Deleted source D1 ${config.d1Name}`, () =>
  wrangler(['d1', 'delete', config.d1Name, '--skip-confirmation']),
);
await ignoreMissing(`Deleted source R2 ${config.r2Bucket}`, () =>
  wrangler(['r2', 'bucket', 'delete', config.r2Bucket]),
);
await ignoreMissing(`Deleted source R2 ${config.tfStateBucket}`, () =>
  wrangler(['r2', 'bucket', 'delete', config.tfStateBucket]),
);
