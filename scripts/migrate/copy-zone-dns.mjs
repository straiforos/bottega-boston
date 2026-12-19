#!/usr/bin/env node
/**
 * Copies DNS from the source zone onto the destination zone.
 *
 * Env: SOURCE_CLOUDFLARE_API_TOKEN, DEST_CLOUDFLARE_API_TOKEN
 * Optional: ZONE_NAME (bottega.boston)
 */
import { appendFileSync } from 'node:fs';
import {
  cfPaginate,
  config,
  destCf,
  findZone,
  requireConfig,
  sourceCf,
} from './cf-api.mjs';
import { dnsRecordPayload, dnsRecordsMatch, shouldCopyDnsRecord } from './dns-records.mjs';

requireConfig(['sourceApiToken', 'destApiToken']);

const sourceZone = await findZone(sourceCf);
if (!sourceZone) {
  console.error(`Source zone ${config.zoneName} not found`);
  process.exit(1);
}

try {
  const dnssec = await sourceCf(`/zones/${sourceZone.id}/dnssec`);
  if (dnssec?.status && dnssec.status !== 'disabled') {
    console.error(`Disable DNSSEC on the source zone before cutover (status=${dnssec.status})`);
    process.exit(1);
  }
} catch (err) {
  console.warn(`Could not read source DNSSEC status: ${err.message}`);
}

const destZone = await findZone(destCf);
if (!destZone) {
  console.error(
    `Destination zone ${config.zoneName} not found. Add the domain in the client Cloudflare dashboard and leave it Pending.`,
  );
  process.exit(1);
}

const sourceRecords = await cfPaginate(sourceCf, `/zones/${sourceZone.id}/dns_records`);
const destRecords = await cfPaginate(destCf, `/zones/${destZone.id}/dns_records`);
const toCopy = sourceRecords.filter((record) => shouldCopyDnsRecord(record, config.zoneName));

for (const record of toCopy) {
  const payload = dnsRecordPayload(record);
  const match = destRecords.find((existing) => dnsRecordsMatch(existing, payload));
  if (match) {
    console.log(`ok ${payload.type} ${payload.name}`);
    continue;
  }
  await destCf(`/zones/${destZone.id}/dns_records`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  console.log(`created ${payload.type} ${payload.name}`);
}

try {
  await destCf(`/zones/${destZone.id}/settings/always_use_https`, {
    method: 'PATCH',
    body: JSON.stringify({ value: 'on' }),
  });
  console.log('Destination Always Use HTTPS is on');
} catch (err) {
  console.warn(`Could not set Always Use HTTPS yet: ${err.message}`);
}

console.log(`Destination zone status=${destZone.status}`);
console.log(`Destination nameservers: ${(destZone.name_servers ?? []).join(', ')}`);
if (config.githubOutput) {
  appendFileSync(
    config.githubOutput,
    `dest_zone_status=${destZone.status}\ndest_nameservers=${(destZone.name_servers ?? []).join(',')}\n`,
  );
}
