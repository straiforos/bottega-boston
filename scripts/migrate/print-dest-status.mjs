#!/usr/bin/env node
/**
 * Prints destination workers.dev URL and zone nameservers for the cutover handoff.
 *
 * Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
 * Optional: ZONE_NAME, WORKER_NAME
 */
import { cf, config, findZone, requireConfig } from './cf-api.mjs';

requireConfig(['apiToken', 'accountId']);

const subdomain = await cf(`/accounts/${config.accountId}/workers/subdomain`);
const host = subdomain?.subdomain
  ? `https://${config.workerName}.${subdomain.subdomain}.workers.dev`
  : '(workers.dev subdomain unavailable)';
console.log(`Destination Worker URL: ${host}`);

const zone = await findZone(cf, config.zoneName, config.accountId);
if (!zone) {
  console.log(`Destination zone ${config.zoneName} is not on this account yet`);
} else {
  console.log(`Destination zone status=${zone.status}`);
  console.log(`Switch Namecheap nameservers to: ${(zone.name_servers ?? []).join(', ')}`);
}
