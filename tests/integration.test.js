import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createRequire } from 'module';
import supertest from 'supertest';
import os from 'os';
import path from 'path';
import fs from 'fs';

// Temp DB dir — isolated from production data, cleaned up after suite
const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'promptpilot-test-'));

// Set env vars BEFORE requiring server.js so module-level code picks them up
process.env.DATA_DIR = testDataDir;
process.env.JWT_SECRET = 'test-secret-minimum-32-chars-long-xxxxx';
process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.OPENAI_API_KEY = 'sk-test-stub';
process.env.OPENAI_MODEL = 'gpt-4o-mini';
process.env.APP_URL = 'http://localhost:0';
process.env.OWNER_EMAIL = 'owner@example.com';
process.env.FIREBASE_PROJECT_ID = 'stub-project';
process.env.FIREBASE_CLIENT_EMAIL = 'firebase-adminsdk@stub.iam.gserviceaccount.com';
process.env.FIREBASE_PRIVATE_KEY =
  '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEAstub\n-----END RSA PRIVATE KEY-----\n';
delete process.env.SENTRY_DSN;
delete process.env.EMAIL_FROM;

const _require = createRequire(import.meta.url);
const { app, db, rateLimitStore } = _require('../server.js');
const request = supertest(app);

afterAll(() => {
  fs.rmSync(testDataDir, { recursive: true, force: true });
});

beforeEach(() => {
  rateLimitStore.clear();
});

// ── helpers ────────────────────────────────────────────────────────────────

function dobYearsAgo(years) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

async function registerUser(email, password = 'Password123!') {
  const res = await request.post('/api/auth/register').send({
    email,
    name: 'Test User',
    password,
    termsAccepted: true,
    marketingOptIn: false,
    birthDate: dobYearsAgo(20),
  });
  return res;
}

// ── 1. COPPA age gate ──────────────────────────────────────────────────────

describe('COPPA age gate', () => {
  it('rejects signup for users under 13', async () => {
    const res = await request.post('/api/auth/register').send({
      email: 'child@example.com',
      name: 'Young User',
      password: 'Password123!',
      termsAccepted: true,
      marketingOptIn: false,
      birthDate: dobYearsAgo(10),
    });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/13/);
    // Verify no row was inserted
    const row = db.prepare('SELECT id FROM users WHERE email = ?').get('child@example.com');
    expect(row).toBeUndefined();
  });

  it('allows signup for users exactly 13', async () => {
    const res = await request.post('/api/auth/register').send({
      email: 'thirteen@example.com',
      name: 'Thirteen User',
      password: 'Password123!',
      termsAccepted: true,
      marketingOptIn: false,
      birthDate: dobYearsAgo(13),
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('allows signup for users over 18', async () => {
    const res = await registerUser('adult@example.com');
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('rejects missing birthDate', async () => {
    const res = await request.post('/api/auth/register').send({
      email: 'nodob@example.com',
      name: 'No DOB',
      password: 'Password123!',
      termsAccepted: true,
      marketingOptIn: false,
    });
    expect(res.status).toBe(403);
  });
});

// ── 2. JWT auth guard ──────────────────────────────────────────────────────

describe('JWT auth guard', () => {
  it('rejects /api/prompts with no token → 401', async () => {
    const res = await request.get('/api/prompts');
    expect(res.status).toBe(401);
  });

  it('rejects /api/prompts with invalid token → 401', async () => {
    const res = await request.get('/api/prompts').set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });

  it('rejects /api/progress with no token → 401', async () => {
    const res = await request.get('/api/progress');
    expect(res.status).toBe(401);
  });

  it('rejects DELETE /api/account with no token → 401', async () => {
    const res = await request.delete('/api/account');
    expect(res.status).toBe(401);
  });

  it('accepts /api/prompts with valid token → 200', async () => {
    const reg = await registerUser('jwt-test@example.com');
    expect(reg.status).toBe(200);
    const res = await request.get('/api/prompts').set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.prompts)).toBe(true);
  });
});

// ── 3. Rate limiting ────────────────────────────────────────────────────────

describe('Rate limiting', () => {
  it('returns 429 after exceeding signup limit (10/min)', async () => {
    // signupLimiter max is 10; fire 11 requests from same IP
    const payload = {
      email: 'ratelimit@example.com',
      name: 'RL User',
      password: 'Password123!',
      termsAccepted: true,
      marketingOptIn: false,
      birthDate: dobYearsAgo(20),
    };
    let lastStatus;
    for (let i = 0; i <= 10; i++) {
      const res = await request
        .post('/api/auth/register')
        .set('X-Forwarded-For', '10.0.0.1')
        .send({ ...payload, email: `ratelimit${i}@example.com` });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});

// ── 4. User isolation ──────────────────────────────────────────────────────

describe('User data isolation', () => {
  it('user B cannot see user A prompt logs', async () => {
    const regA = await registerUser('user-a@example.com');
    const regB = await registerUser('user-b@example.com');
    expect(regA.status).toBe(200);
    expect(regB.status).toBe(200);

    const userA = db.prepare('SELECT id FROM users WHERE email = ?').get('user-a@example.com');

    // Insert a prompt log owned by user A directly
    db.prepare(
      'INSERT INTO prompt_logs (raw_prompt, optimized_prompt, quality_score, tool, intent, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'user A secret prompt',
      'improved',
      90,
      'chatgpt',
      'writing',
      new Date().toISOString(),
      userA.id
    );

    // User B fetches their prompts — should NOT see user A's row
    const res = await request.get('/api/prompts').set('Authorization', `Bearer ${regB.body.token}`);
    expect(res.status).toBe(200);
    const found = res.body.prompts.some(p => p.raw_prompt === 'user A secret prompt');
    expect(found).toBe(false);
  });

  it('user A cannot rate user B prompt', async () => {
    const regA = await registerUser('rating-a@example.com');
    const regB = await registerUser('rating-b@example.com');
    expect(regA.status).toBe(200);
    expect(regB.status).toBe(200);

    const userB = db.prepare('SELECT id FROM users WHERE email = ?').get('rating-b@example.com');

    // Insert a prompt log owned by user B
    const { lastInsertRowid } = db
      .prepare(
        'INSERT INTO prompt_logs (raw_prompt, optimized_prompt, quality_score, tool, intent, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'user B prompt',
        'improved',
        80,
        'chatgpt',
        'writing',
        new Date().toISOString(),
        userB.id
      );

    // User A tries to rate user B's prompt → 403
    const res = await request
      .post('/api/rate')
      .set('Authorization', `Bearer ${regA.body.token}`)
      .send({ id: lastInsertRowid, rating: 'good' });
    expect(res.status).toBe(403);
  });
});

// ── 5. GDPR cascade delete ─────────────────────────────────────────────────

describe('GDPR cascade delete', () => {
  it('DELETE /api/account removes user, prompts, and feedback rows', async () => {
    const reg = await registerUser('delete-me@example.com');
    expect(reg.status).toBe(200);

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get('delete-me@example.com');

    // Seed prompt log and feedback for this user
    db.prepare(
      'INSERT INTO prompt_logs (raw_prompt, optimized_prompt, quality_score, tool, intent, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('my prompt', 'improved', 85, 'chatgpt', 'writing', new Date().toISOString(), user.id);
    db.prepare('INSERT INTO feedback (message, email, created_at) VALUES (?, ?, ?)').run(
      'great app',
      'delete-me@example.com',
      new Date().toISOString()
    );

    const res = await request
      .delete('/api/account')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);

    // All user data must be gone
    expect(db.prepare('SELECT id FROM users WHERE id = ?').get(user.id)).toBeUndefined();
    expect(db.prepare('SELECT id FROM prompt_logs WHERE user_id = ?').get(user.id)).toBeUndefined();
    expect(
      db.prepare('SELECT id FROM feedback WHERE email = ?').get('delete-me@example.com')
    ).toBeUndefined();
  });

  it('returns 401 when deleting without a token', async () => {
    const res = await request.delete('/api/account');
    expect(res.status).toBe(401);
  });
});

// ── 6. Server boots without SENTRY_DSN ────────────────────────────────────

describe('Sentry optional', () => {
  it('health endpoint returns ok when SENTRY_DSN is absent', async () => {
    // SENTRY_DSN was deleted in setup — server is already running without it
    const res = await request.get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
