#!/usr/bin/env node
/**
 * Attaches apex + www to the destination Worker after the zone is Active.
 *
 * Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
 * Optional: ZONE_NAME, WORKER_NAME
 */
import { cf, config, findZone, requireConfig } from './cf-api.mjs';

requireConfig(['apiToken', 'accountId']);

const zone = await findZone(cf, config.zoneName, config.accountId);
if (!zone) {
  console.error(`Zone ${config.zoneName} not found`);
  process.exit(1);
}
if (zone.status !== 'active') {
  console.error(`Zone ${config.zoneName} is ${zone.status}; wait until it is Active`);
  process.exit(1);
}

for (const hostname of [config.zoneName, `www.${config.zoneName}`]) {
  const attached = await cf(`/accounts/${config.accountId}/workers/domains`, {
    method: 'PUT',
    body: JSON.stringify({
      hostname,
      service: config.workerName,
      zone_id: zone.id,
      zone_name: config.zoneName,
      enabled: true,
      previews_enabled: false,
    }),
  });
  console.log(`Attached ${hostname} → ${attached.service} (${attached.id})`);
}
