'use strict';
/**
 * Security read 2026-12-26 (vault DUET-JOBS job 6). Two defaults that failed open:
 * - CORS without CORS_ORIGIN answered every site WITH the sign-in cookie (origin: true).
 * - The internal secret was compared with !==, which leaks how much of it matched by timing.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { corsOrigin, sameSecret } = require('../src/safeguards');

test('with CORS_ORIGIN unset, only the app\'s own address may call with the cookie', () => {
  assert.strictEqual(corsOrigin('', 'https://media.example.test/'), 'https://media.example.test');
  assert.strictEqual(corsOrigin(undefined, 'https://media.example.test/path'), 'https://media.example.test');
  assert.strictEqual(corsOrigin('https://other.example.test', 'https://media.example.test'), 'https://other.example.test');
  assert.strictEqual(corsOrigin('', 'not a url'), false, 'no usable address: no site at all, never every site');
});

test('the internal secret matches only itself, and an unset secret matches nothing', () => {
  assert.strictEqual(sameSecret('FAKE-secret', 'FAKE-secret'), true);
  assert.strictEqual(sameSecret('FAKE-secreT', 'FAKE-secret'), false);
  assert.strictEqual(sameSecret('FAKE', 'FAKE-secret'), false);
  assert.strictEqual(sameSecret(undefined, ''), false);
  assert.strictEqual(sameSecret('', ''), false);
});

test('index.js uses both, and no longer falls back to every origin', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.js'), 'utf8');
  assert.ok(!/CORS_ORIGIN\s*\|\|\s*true/.test(src));
  assert.match(src, /corsOrigin\(process\.env\.CORS_ORIGIN, PUBLIC_URL\)/);
  assert.match(src, /sameSecret\(given, INTERNAL_SECRET\)/);
});
