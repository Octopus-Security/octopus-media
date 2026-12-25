'use strict';
/** Export and delete my data: nothing without a ticket; one person's delete never touches another's rows. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SLUG = 'media';
const SAM = { username: 'sam', userId: 5 }, ALEX = { username: 'alex', userId: 55 };
const tickets = new Map();
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const auth = http.createServer((req, res) => {
  let b = ''; req.on('data', d => { b += d; }); req.on('end', () => {
    const { ticket, app } = JSON.parse(b || '{}');
    const who = req.url === '/api/auth/data-ticket/redeem' && app === SLUG && tickets.get(ticket);
    tickets.delete(ticket);
    res.writeHead(who ? 200 : 403, { 'Content-Type': 'application/json' }).end(JSON.stringify(who ? { success: true, ...who } : {}));
  });
});
let base, n = 0;
async function ask(who, action) {
  const ticket = (++n).toString(16).padStart(64, '0');
  if (who) tickets.set(ticket, { ...who, action });
  const r = await fetch(`${base}/api/user-data`, { method: 'POST', headers: { 'X-Data-Ticket': ticket } });
  return { status: r.status, body: await r.json() };
}
const exported = async who => { const { status, body } = await ask(who, 'export'); assert.equal(status, 200); return body.data; };
const counts = async who => Object.fromEntries(Object.entries(await exported(who)).map(([k, v]) => [k, v.length]));
const NO_TICKET = async () => {
  assert.equal((await fetch(`${base}/api/user-data`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"username":"sam","action":"delete"}' })).status, 401);
  assert.equal((await ask(null)).status, 403);
};

const { createUserData, onFastify } = require('../src/user-data');
// No database in these tests: a stand-in pool that understands the two statements used.
let rows = [{ id: 1, user_id: 'sam', title: 'Bebop' }, { id: 2, user_id: 'alex', title: 'Trigun' }];
const pool = { async query(sql, [who]) {
  assert.match(sql, /WHERE (me\.)?user_id = \$1/);
  const mine = rows.filter(r => r.user_id === who);
  if (/^DELETE FROM media_entries/.test(sql)) rows = rows.filter(r => r.user_id !== who);
  return { rows: mine, rowCount: mine.length };
} };
let app;
before(async () => {
  app = require('fastify')();
  app.post('/api/user-data', onFastify(createUserData({ pool, authUrl: await listen(auth), select: 'SELECT * FROM media_entries me' })));
  base = await app.listen({ port: 0, host: '127.0.0.1' });
});
after(async () => { await app.close(); auth.close(); });

test('without a ticket nothing is read or deleted', NO_TICKET);

test('export holds my rows only; delete removes them; everybody else keeps theirs', async () => {
  const before = await counts(ALEX);
  for (const [k, v] of Object.entries(await counts(SAM))) assert.equal(v, 1, `sam has one of ${k}`);
  assert.equal((await ask(SAM, 'delete')).status, 200);
  for (const [k, v] of Object.entries(await counts(SAM))) assert.equal(v, 0, `${k} is gone`);
  assert.deepEqual(await counts(ALEX), before);
  for (const [k, v] of Object.entries(before)) assert.equal(v, 1, `alex has one of ${k}`);
});

test('the sign-in and app-access hooks both let the ticket route through', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/index.js'), 'utf8');
  assert.equal(src.split("bare === '/api/user-data'").length - 1, 2);
});
