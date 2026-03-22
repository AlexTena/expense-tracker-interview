import express from 'express';
import request from 'supertest';

vi.mock('../../src/services/authService.js', () => ({
  register: vi.fn(),
  login: vi.fn(),
}));

vi.mock('../../src/logger.js', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import authRouter from '../../src/routes/auth';
import * as authService from '../../src/services/authService';

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

const mockedAuthService = vi.mocked(authService);

describe('POST /api/auth/register', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 201 with user and token on success', async () => {
    mockedAuthService.register.mockResolvedValue({
      user: { id: 1, email: 'test@example.com' },
      token: 'fake-token',
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ user: { id: 1, email: 'test@example.com' }, token: 'fake-token' });
  });

  it('returns 400 on invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid input');
  });

  it('returns 400 when password is too short', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid input');
  });

  it('returns 409 when email already registered', async () => {
    mockedAuthService.register.mockRejectedValue(new Error('Email already registered'));

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Email already registered');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 with user and token on success', async () => {
    mockedAuthService.login.mockResolvedValue({
      user: { id: 1, email: 'test@example.com' },
      token: 'fake-token',
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: 1, email: 'test@example.com' }, token: 'fake-token' });
  });

  it('returns 400 on invalid input', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid input');
  });

  it('returns 401 on wrong credentials', async () => {
    mockedAuthService.login.mockRejectedValue(new Error('Invalid email or password'));

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('returns 400 on empty body', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({});

    expect(res.status).toBe(400);
  });
});
