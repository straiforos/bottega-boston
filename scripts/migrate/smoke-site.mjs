#!/usr/bin/env node
/**
 * Fails unless the given origin serves the site, menu, and one media object.
 *
 * Env: SMOKE_ORIGIN (https://bottega.boston or the destination workers.dev URL)
 */
const origin = (process.env.SMOKE_ORIGIN ?? '').replace(/\/+$/, '');
if (!origin) {
  console.error('SMOKE_ORIGIN is required');
  process.exit(1);
}

async function expectOk(path) {
  const url = `${origin}${path}`;
  const res = await fetch(url, { redirect: 'manual' });
  console.log(`${res.status} ${url}`);
  if (res.status >= 400) {
    throw new Error(`${url} returned ${res.status}`);
  }
  return res;
}

const home = await expectOk('/');
const html = await home.text();
await expectOk('/menu');

const media = html.match(/\/media\/[^"'\\\s)]+/);
if (!media) {
  throw new Error(`No /media/ URL found on ${origin}/`);
}
await expectOk(media[0]);
console.log('Smoke checks passed');
