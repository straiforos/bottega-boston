/** DNS types that Workers custom domains own after cutover. */
const WORKER_HOST_TYPES = new Set(['A', 'AAAA', 'CNAME']);

/**
 * Copy mail and verification records. Skip apex/www address records so the
 * destination Worker can attach those hostnames after the zone is Active.
 */
export function shouldCopyDnsRecord(record, zoneName) {
  const type = String(record?.type ?? '').toUpperCase();
  if (!type || type === 'NS' || type === 'SOA') return false;

  const name = String(record?.name ?? '')
    .replace(/\.$/, '')
    .toLowerCase();
  const zone = zoneName.toLowerCase();
  const workerHost = name === zone || name === `www.${zone}`;
  if (workerHost && WORKER_HOST_TYPES.has(type)) return false;
  return true;
}

export function dnsRecordPayload(record) {
  const payload = {
    type: record.type,
    name: record.name,
    content: record.content,
    ttl: record.ttl ?? 1,
    proxied: Boolean(record.proxied),
  };
  if (record.type === 'MX' && record.priority != null) payload.priority = record.priority;
  if (record.comment) payload.comment = record.comment;
  return payload;
}

export function dnsRecordsMatch(existing, payload) {
  if (existing.type !== payload.type || existing.name !== payload.name) return false;
  if (payload.type === 'MX') {
    return existing.content === payload.content && existing.priority === payload.priority;
  }
  const left = String(existing.content ?? '').replace(/^"|"$/g, '');
  const right = String(payload.content ?? '').replace(/^"|"$/g, '');
  return left === right;
}
