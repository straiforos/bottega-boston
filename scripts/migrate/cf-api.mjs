/**
 * Cloudflare cutover config, read from the environment (12-factor).
 *
 * CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID — account for this process
 * SOURCE_CLOUDFLARE_API_TOKEN, SOURCE_CLOUDFLARE_ACCOUNT_ID
 * DEST_CLOUDFLARE_API_TOKEN, DEST_CLOUDFLARE_ACCOUNT_ID
 * ZONE_NAME, WORKER_NAME, D1_NAME, R2_BUCKET, TF_STATE_BUCKET
 */

function readEnv(name, fallback = '') {
  const value = process.env[name]?.trim();
  return value || fallback;
}

function requireValue(name, value) {
  if (!value) {
    console.error(`${name} is required`);
    process.exit(1);
  }
  return value;
}

export const config = {
  apiToken: readEnv('CLOUDFLARE_API_TOKEN'),
  accountId: readEnv('CLOUDFLARE_ACCOUNT_ID'),
  sourceApiToken: readEnv('SOURCE_CLOUDFLARE_API_TOKEN'),
  sourceAccountId: readEnv('SOURCE_CLOUDFLARE_ACCOUNT_ID'),
  destApiToken: readEnv('DEST_CLOUDFLARE_API_TOKEN'),
  destAccountId: readEnv('DEST_CLOUDFLARE_ACCOUNT_ID'),
  zoneName: readEnv('ZONE_NAME', 'bottega.boston'),
  workerName: readEnv('WORKER_NAME', 'bottega-boston'),
  d1Name: readEnv('D1_NAME', 'bottega'),
  r2Bucket: readEnv('R2_BUCKET', 'bottega-media'),
  tfStateBucket: readEnv('TF_STATE_BUCKET', 'bottega-tfstate'),
  cleanupConfirm: readEnv('CLEANUP_CONFIRM'),
  zoneWaitSeconds: Number(readEnv('ZONE_WAIT_SECONDS', '2700')),
  d1Dump: readEnv('D1_DUMP'),
  githubOutput: readEnv('GITHUB_OUTPUT'),
};

export function requireConfig(keys) {
  for (const key of keys) {
    requireValue(key, config[key]);
  }
  return config;
}

async function cfRequest(token, path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const body = await res.json();
  if (!body.success) {
    const msg = (body.errors ?? []).map((e) => e.message).join('; ') || res.statusText;
    const err = new Error(`${path}: ${msg}`);
    err.status = res.status;
    err.errors = body.errors ?? [];
    throw err;
  }
  return body.result;
}

export async function cf(path, init = {}) {
  return cfRequest(requireValue('CLOUDFLARE_API_TOKEN', config.apiToken), path, init);
}

export async function sourceCf(path, init = {}) {
  return cfRequest(
    requireValue('SOURCE_CLOUDFLARE_API_TOKEN', config.sourceApiToken),
    path,
    init,
  );
}

export async function destCf(path, init = {}) {
  return cfRequest(requireValue('DEST_CLOUDFLARE_API_TOKEN', config.destApiToken), path, init);
}

export async function cfPaginate(request, path) {
  const out = [];
  let page = 1;
  for (;;) {
    const join = path.includes('?') ? '&' : '?';
    const chunk = await request(`${path}${join}page=${page}&per_page=100`);
    const rows = Array.isArray(chunk) ? chunk : [];
    out.push(...rows);
    if (rows.length < 100) return out;
    page += 1;
  }
}

export async function findZone(request, zoneName = config.zoneName, accountId = '') {
  const params = new URLSearchParams({ name: zoneName });
  if (accountId) params.set('account.id', accountId);
  const zones = await request(`/zones?${params}`);
  const list = Array.isArray(zones) ? zones : [];
  if (!accountId) return list[0];
  return list.find((zone) => zone.account?.id === accountId);
}
