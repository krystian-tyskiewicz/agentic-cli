import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createApp } from '../../api/app.js';

const exec = promisify(execFile);
const bin = new URL('../bin/gym.js', import.meta.url).pathname;
let server, apiUrl;

test.before(async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), 'data.json');
  server = createApp(file).listen(0);
  await new Promise((r) => server.once('listening', r));
  apiUrl = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const gym = async (token, ...args) => {
  const env = { ...process.env, GYM_API_URL: apiUrl, GYM_TOKEN: token || '' };
  return JSON.parse((await exec('node', [bin, ...args], { env })).stdout);
};

test('login, book, list and cancel through the CLI', async () => {
  const { token } = await gym('', 'login', '--email', 'carla@gym.test', '--password', 'demo123');

  assert.equal((await gym(token, 'classes', 'list')).length, 5);

  const booking = await gym(token, 'classes', 'book', 'c4');
  assert.deepEqual((await gym(token, 'bookings', 'list')).map((b) => b.id), [booking.id]);

  assert.deepEqual(await gym(token, 'bookings', 'cancel', booking.id), { id: booking.id, cancelled: true });
});

test('schema lists commands', async () => {
  const commands = (await gym('', 'schema')).map((c) => c.command);
  assert.ok(commands.includes('classes book'));
});
