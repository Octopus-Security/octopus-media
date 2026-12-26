// A season or episode update from the card sends only those two fields. The
// PATCH route used to set notes = $2 regardless, so it wiped the notes (found
// 2026-12-23 while writing the user manual). No database in these tests, so
// this checks the route's SQL and guards directly.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.js'), 'utf8');
const route = src.slice(src.indexOf("app.patch('/api/entries/:id'"));
const body = route.slice(0, route.indexOf('app.', 10));

test('notes change only when the request sends them', () => {
  assert.doesNotMatch(body, /notes\s*=\s*\$2\s*,/);
  assert.match(body, /CASE WHEN \$4::boolean THEN \$2 ELSE notes END/);
  assert.match(body, /hasOwnProperty\.call\(req\.body \|\| \{\}, 'notes'\)/);
});

test('music details change only when one of them is sent', () => {
  assert.match(body, /\['artist', 'album', 'song'\]\.some/);
});

test('nothing returns to the visitor between BEGIN and COMMIT', () => {
  for (const [, inside] of src.matchAll(/query\('BEGIN'\)([\s\S]*?)query\('COMMIT'\)/g)) assert.doesNotMatch(inside, /\breturn\b/);
});
