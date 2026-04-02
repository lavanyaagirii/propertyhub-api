const request = require('supertest');
const app     = require('../app');
const User    = require('../models/User');

// ── Helper: create an admin user and return login response ──
async function createAdminAndLogin(email = 'admin@test.in', password = 'Test@1234') {
  await User.create({ name: 'Test Admin', email, password, role: 'admin' });
  return request(app).post('/api/auth/login').send({ email, password });
}

// ─────────────────────────────────────────
describe('POST /api/auth/login', () => {
// ─────────────────────────────────────────

  it('returns a JWT token and user object on valid credentials', async () => {
    await User.create({ name: 'Amit', email: 'amit@test.in', password: 'Test@1234', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'amit@test.in', password: 'Test@1234' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('amit@test.in');
    expect(res.body.user.role).toBe('admin');
    // Password must never appear in response
    expect(res.body.user.password).toBeUndefined();
  });

  it('returns 401 on wrong password', async () => {
    await User.create({ name: 'Amit', email: 'amit2@test.in', password: 'Test@1234', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'amit2@test.in', password: 'WrongPass!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it('returns 401 on unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.in', password: 'Test@1234' });

    expect(res.status).toBe(401);
  });

  it('returns 400 when password is missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'amit@test.in' });

    expect(res.status).toBe(400);
  });

  it('returns 401 for deactivated users', async () => {
    await User.create({ name: 'Inactive', email: 'inactive@test.in', password: 'Test@1234', isActive: false });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inactive@test.in', password: 'Test@1234' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────
describe('GET /api/auth/me', () => {
// ─────────────────────────────────────────

  it('returns the logged-in user for a valid token', async () => {
    const loginRes = await createAdminAndLogin('me@test.in');
    const token = loginRes.body.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me@test.in');
  });

  it('returns 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a malformed token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer this.is.not.valid');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────
describe('POST /api/auth/register', () => {
// ─────────────────────────────────────────

  it('admin can register a new agent', async () => {
    const loginRes = await createAdminAndLogin('regadmin@test.in');
    const token = loginRes.body.token;

    const res = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Agent', email: 'agent@test.in', password: 'Agent@1234', phone: '9999999999', role: 'agent' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('agent');
  });

  it('returns 403 if non-admin tries to register', async () => {
    await User.create({ name: 'Agent', email: 'ag@test.in', password: 'Test@1234', role: 'agent' });
    const loginRes = await request(app).post('/api/auth/login').send({ email: 'ag@test.in', password: 'Test@1234' });
    const token = loginRes.body.token;

    const res = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Another', email: 'another@test.in', password: 'Test@1234' });

    expect(res.status).toBe(403);
  });

  it('returns 400 on duplicate email', async () => {
    const loginRes = await createAdminAndLogin('dup@test.in');
    const token = loginRes.body.token;

    await User.create({ name: 'Existing', email: 'exists@test.in', password: 'Test@1234' });

    const res = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dup', email: 'exists@test.in', password: 'Test@1234' });

    expect(res.status).toBe(400);
  });
});
