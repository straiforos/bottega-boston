#!/usr/bin/env node
/**
 * Creates destination D1 + R2 and applies the staff-upload CORS policy.
 *
 * Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
 * Optional: D1_NAME (bottega), R2_BUCKET (bottega-media), TF_STATE_BUCKET (bottega-tfstate)
 */
import { appendFileSync } from 'node:fs';
import { cf, config, requireConfig } from './cf-api.mjs';
import { parseJsonOutput, wrangler } from './wrangler-cmd.mjs';

requireConfig(['apiToken', 'accountId']);

async function ensureBucket(name) {
  try {
    await wrangler(['r2', 'bucket', 'create', name]);
    console.log(`Created R2 bucket ${name}`);
  } catch (err) {
    const text = String(err.message || err);
    if (/already exists/i.test(text)) {
      console.log(`R2 bucket ${name} already exists`);
      return;
    }
    if (text.includes('10042')) {
      throw new Error('R2 is not enabled on the destination account (API 10042)');
    }
    throw err;
  }
}

async function d1Id() {
  const listed = parseJsonOutput((await wrangler(['d1', 'list', '--json'])).stdout);
  const match = listed.find((row) => row.name === config.d1Name);
  if (match?.uuid) return match.uuid;
  await wrangler(['d1', 'create', config.d1Name]);
  const again = parseJsonOutput((await wrangler(['d1', 'list', '--json'])).stdout);
  const created = again.find((row) => row.name === config.d1Name);
  if (!created?.uuid) throw new Error(`Created D1 ${config.d1Name} but could not read its id`);
  return created.uuid;
}

await ensureBucket(config.tfStateBucket);
await ensureBucket(config.r2Bucket);

await cf(`/accounts/${config.accountId}/r2/buckets/${config.r2Bucket}/cors`, {
  method: 'PUT',
  body: JSON.stringify({
    rules: [
      {
        id: 'staff-browser-uploads',
        allowed: {
          origins: [
            'https://bottega.boston',
            'https://www.bottega.boston',
            'http://localhost:3000',
            'http://127.0.0.1:3000',
          ],
          methods: ['PUT', 'GET', 'HEAD'],
          headers: ['Content-Type'],
        },
        exposeHeaders: ['ETag'],
        maxAgeSeconds: 3600,
      },
    ],
  }),
});
console.log(`Set CORS on ${config.r2Bucket}`);

const databaseId = await d1Id();
console.log(`D1 ${config.d1Name} id=${databaseId}`);
if (config.githubOutput) {
  appendFileSync(config.githubOutput, `d1_database_id=${databaseId}\n`);
}
