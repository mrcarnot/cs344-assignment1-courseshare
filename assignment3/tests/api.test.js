// API tests against a temporary MongoDB and a real HTTP server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/app.js';
import { seed } from '../server/seed.js';

process.env.JWT_SECRET = randomBytes(32).toString('hex');
const password = randomBytes(9).toString('hex');
let mongo, server, base, alice, bob, admin, guest, id;

/** A small client that keeps its own cookie. */
function client() {
  let cookie = '';
  return async (method, path, body, { header = 'CourseShare', raw } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { Cookie: cookie, 'Content-Type': 'application/json', ...(header && { 'X-Requested-With': header }) },
      body: raw ?? (body && JSON.stringify(body)),
    });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: res.status === 204 ? null : await res.json(), set };
  };
}

const good = { title: 'Compiler Design Notes', course: 'cs-401', type: 'Notes', week: '2', url: 'https://example.com/compilers', desc: 'Parsing.' };

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('courseshare_test'));
  await seed(password);
  server = createApp().listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
  [alice, bob, admin, guest] = [client(), client(), client(), client()];
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

test('visitors can list the 7 seeded records', async () => {
  const r = await guest('GET', '/materials');
  assert.equal(r.status, 200);
  assert.equal(r.body.materials.length, 7);
});

test('registration hashes the password, ignores a requested role and sets a safe cookie', async () => {
  const r = await alice('POST', '/auth/register', { name: 'Alice', email: 'alice@example.com', password, role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'student');
  assert.match(r.set, /HttpOnly/);
  assert.match(r.set, /SameSite=Strict/);
  const stored = await mongoose.model('User').findOne({ email: 'alice@example.com' }).lean();
  assert.notEqual(stored.passwordHash, password);
  assert.match(stored.passwordHash, /^\$2/);
  assert.equal((await bob('POST', '/auth/register', { name: 'Bob', email: 'bob@example.com', password })).status, 201);
});

test('registration rejects short passwords and repeated emails', async () => {
  assert.equal((await guest('POST', '/auth/register', { name: 'X Y', email: 'x@example.com', password: 'short' })).status, 422);
  assert.equal((await guest('POST', '/auth/register', { name: 'Alice', email: 'ALICE@example.com', password })).status, 409);
});

test('login rejects a wrong password and query-object injection', async () => {
  assert.equal((await guest('POST', '/auth/login', { email: 'alice@example.com', password: 'wrong-password' })).status, 401);
  assert.equal((await guest('POST', '/auth/login', { email: { $ne: null }, password: { $ne: null } })).status, 401);
  assert.equal((await admin('POST', '/auth/login', { email: 'admin@example.com', password })).status, 200);
});

test('repeated failed logins are slowed down', async () => {
  let status;
  for (let i = 0; i < 6; i++) status = (await guest('POST', '/auth/login', { email: 'nobody@example.com', password: 'x' })).status;
  assert.equal(status, 429);
});

test('writes need sign-in and the request header', async () => {
  assert.equal((await guest('POST', '/materials', good)).status, 401);
  assert.equal((await alice('POST', '/materials', good, { header: null })).status, 403);
});

test('invalid input is rejected with field messages', async () => {
  const r = await alice('POST', '/materials', { ...good, title: 'abc', url: 'ftp://x.org/a', week: 17 });
  assert.equal(r.status, 422);
  assert.deepEqual(Object.keys(r.body.fields).sort(), ['title', 'url', 'week']);
  assert.equal((await alice('POST', '/materials', null, { raw: '{bad' })).status, 400);
});

test('a signed-in user can create, and duplicates are refused', async () => {
  const r = await alice('POST', '/materials', { ...good, author: 'Someone else' });
  assert.equal(r.status, 201);
  assert.equal(r.body.material.course, 'CS401');
  assert.equal(r.body.material.author, 'Alice');
  id = r.body.material.id;
  assert.equal((await bob('POST', '/materials', { ...good, title: 'COMPILER DESIGN NOTES' })).status, 409);
});

test('the owner can update', async () => {
  const r = await alice('PUT', `/materials/${id}`, { ...good, title: 'Compiler Design Notes v2' });
  assert.equal(r.status, 200);
  assert.equal(r.body.material.title, 'Compiler Design Notes v2');
});

test('another student cannot update or delete', async () => {
  assert.equal((await bob('PUT', `/materials/${id}`, good)).status, 403);
  assert.equal((await bob('DELETE', `/materials/${id}`)).status, 403);
});

test('helpful votes count once per user', async () => {
  await bob('PUT', `/materials/${id}/helpful`);
  assert.equal((await bob('PUT', `/materials/${id}/helpful`)).body.material.helpful, 1);
  assert.equal((await bob('DELETE', `/materials/${id}/helpful`)).body.material.helpful, 0);
});

test('bookmarks are private to each user', async () => {
  assert.equal((await guest('GET', '/materials?saved=1')).status, 401);
  assert.equal((await bob('PUT', `/materials/${id}/bookmark`)).body.material.saved, true);
  assert.equal((await bob('GET', '/materials?saved=1')).body.materials.length, 1);
  assert.equal((await alice('GET', '/materials?saved=1')).body.materials.length, 0);
});

test('search treats special characters as text', async () => {
  assert.equal((await guest('GET', '/materials?q=.*')).body.materials.length, 0);
  assert.equal((await guest('GET', '/materials?q=recursion')).body.materials.length, 1);
});

test('admin can delete any record; bookmarks are cleaned up', async () => {
  assert.equal((await admin('DELETE', `/materials/${id}`)).status, 204);
  assert.equal((await guest('GET', `/materials/${id}`)).status, 404);
  assert.equal((await bob('GET', '/materials?saved=1')).body.materials.length, 0);
});

test('unknown ids and routes return 404, and logout ends the session', async () => {
  assert.equal((await guest('GET', '/materials/not-an-id')).status, 404);
  assert.equal((await guest('GET', '/nothing')).status, 404);
  assert.equal((await alice('POST', '/auth/logout')).status, 204);
});
