import { describe, expect, it } from 'vitest';
import { dnsRecordPayload, dnsRecordsMatch, shouldCopyDnsRecord } from './dns-records.mjs';

const zone = 'bottega.boston';

describe('shouldCopyDnsRecord', () => {
  it('copies mail and verification records', () => {
    expect(shouldCopyDnsRecord({ type: 'MX', name: zone }, zone)).toBe(true);
    expect(shouldCopyDnsRecord({ type: 'TXT', name: zone }, zone)).toBe(true);
    expect(
      shouldCopyDnsRecord({ type: 'TXT', name: `resend._domainkey.${zone}` }, zone),
    ).toBe(true);
  });

  it('skips apex and www Worker address records', () => {
    expect(shouldCopyDnsRecord({ type: 'A', name: zone }, zone)).toBe(false);
    expect(shouldCopyDnsRecord({ type: 'AAAA', name: `www.${zone}` }, zone)).toBe(false);
    expect(shouldCopyDnsRecord({ type: 'CNAME', name: `www.${zone}` }, zone)).toBe(false);
  });

  it('skips nameserver records', () => {
    expect(shouldCopyDnsRecord({ type: 'NS', name: zone }, zone)).toBe(false);
  });
});

describe('dnsRecordPayload', () => {
  it('keeps MX priority and never proxies copied Worker hosts', () => {
    expect(
      dnsRecordPayload({
        type: 'MX',
        name: zone,
        content: 'eforward1.registrar-servers.com',
        priority: 10,
        proxied: false,
      }),
    ).toMatchObject({ type: 'MX', priority: 10, proxied: false });
  });
});

describe('dnsRecordsMatch', () => {
  it('treats quoted TXT values as equal', () => {
    expect(
      dnsRecordsMatch(
        { type: 'TXT', name: zone, content: '"v=spf1 include:amazonses.com ~all"' },
        { type: 'TXT', name: zone, content: 'v=spf1 include:amazonses.com ~all' },
      ),
    ).toBe(true);
  });
});
