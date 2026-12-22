import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';

let server, base;

test.before(async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), 'data.json');
  server = createApp(file).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const api = async (method, url, body, token) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const login = async (email) => (await api('POST', '/auth/login', { email, password: 'demo123' })).body.token;

test('protected endpoints require a token', async () => {
  assert.equal((await api('GET', '/classes')).status, 401);
});

test('register then login', async () => {
  const reg = await api('POST', '/auth/register', { name: 'Dan', email: 'dan@gym.test', password: 'pw' });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.passwordHash, undefined);
  assert.equal((await api('POST', '/auth/login', { email: 'dan@gym.test', password: 'bad' })).status, 401);
  assert.ok((await api('POST', '/auth/login', { email: 'dan@gym.test', password: 'pw' })).body.token);
});

test('book, list and cancel a class', async () => {
  const anna = await login('anna@gym.test');
  const bob = await login('bob@gym.test');

  const booked = await api('POST', '/classes/c2/book', undefined, anna);
  assert.equal(booked.status, 201);
  assert.equal((await api('POST', '/classes/c2/book', undefined, anna)).status, 409);

  const mine = await api('GET', '/members/m1/bookings', undefined, anna);
  assert.ok(mine.body.some((b) => b.id === booked.body.id));

  assert.equal((await api('DELETE', `/bookings/${booked.body.id}`, undefined, bob)).status, 403);
  assert.equal((await api('DELETE', `/bookings/${booked.body.id}`, undefined, anna)).status, 200);
});
