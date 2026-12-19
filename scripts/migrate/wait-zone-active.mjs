#!/usr/bin/env node
/**
 * Polls until the destination zone is Active after the registrar nameserver switch.
 *
 * Env: CLOUDFLARE_API_TOKEN
 * Optional: ZONE_NAME, ZONE_WAIT_SECONDS (default 2700)
 */
import { cf, config, findZone, requireConfig } from './cf-api.mjs';

requireConfig(['apiToken', 'accountId']);

const timeoutMs = config.zoneWaitSeconds * 1000;
const started = Date.now();

for (;;) {
  const zone = await findZone(cf, config.zoneName, config.accountId);
  if (!zone) {
    console.error(`Zone ${config.zoneName} not found on the destination account`);
    process.exit(1);
  }
  console.log(`Zone ${config.zoneName} status=${zone.status}`);
  if (zone.status === 'active') {
    console.log(`Destination nameservers: ${(zone.name_servers ?? []).join(', ')}`);
    process.exit(0);
  }
  if (Date.now() - started > timeoutMs) {
    console.error(
      `Timed out waiting for ${config.zoneName} to become Active. Switch Namecheap nameservers to: ${(zone.name_servers ?? []).join(', ')}`,
    );
    process.exit(1);
  }
  await new Promise((resolve) => setTimeout(resolve, 20000));
}
