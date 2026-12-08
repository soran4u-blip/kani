// Checks request validation on a running API (npm run dev). Only invalid
// requests are sent, so nothing is written to the database. Skipped when the
// API is not running.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const BASE = process.env.API_TEST_URL ?? 'http://localhost:4000';
const running = await fetch(`${BASE}/health`)
  .then((r) => r.ok)
  .catch(() => false);

async function post(path: string, body: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as Record<string, any> | null };
}

test('register: refuses without the 18+ and AI-disclosure ticks', { skip: !running }, async () => {
  const { status, json } = await post('/api/auth/register', { displayName: 'Test' });
  assert.equal(status, 400);
  assert.ok(json?.details?.fieldErrors?.isAdultVerified);
  assert.ok(json?.details?.fieldErrors?.aiDisclosureAccepted);
});

test('register: refuses a malformed email', { skip: !running }, async () => {
  const { status, json } = await post('/api/auth/register', {
    displayName: 'Test',
    email: 'not-an-email',
    isAdultVerified: true,
    aiDisclosureAccepted: true,
  });
  assert.equal(status, 400);
  assert.ok(json?.details?.fieldErrors?.email);
});

test('register: refuses a short password and an unknown language', { skip: !running }, async () => {
  const { status, json } = await post('/api/auth/register', {
    displayName: 'Test',
    password: 'short',
    preferredLanguage: 'fr',
    isAdultVerified: true,
    aiDisclosureAccepted: true,
  });
  assert.equal(status, 400);
  assert.ok(json?.details?.fieldErrors?.password);
  assert.ok(json?.details?.fieldErrors?.preferredLanguage);
});

test('login: refuses a malformed email', { skip: !running }, async () => {
  const { status } = await post('/api/auth/login', { email: 'nope', password: 'whatever123' });
  assert.equal(status, 400);
});
