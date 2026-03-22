import jwt from 'jsonwebtoken';
import { authenticateToken, generateToken, JWT_SECRET } from '../../src/middleware/auth';

vi.mock('../../src/logger.js', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

function mockReq(authHeader?: string) {
  return { headers: { authorization: authHeader }, path: '/test' } as any;
}

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('authenticateToken', () => {
  it('calls next() with valid token and attaches user', () => {
    const token = generateToken({ userId: 1, email: 'test@example.com' });
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();
    const next = vi.fn();

    authenticateToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toMatchObject({ userId: 1, email: 'test@example.com' });
  });

  it('returns 401 when no token provided', () => {
    const req = mockReq();
    const res = mockRes();
    const next = vi.fn();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 when token is invalid', () => {
    const req = mockReq('Bearer invalid-token');
    const res = mockRes();
    const next = vi.fn();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 for expired token', () => {
    const expired = jwt.sign(
      { userId: 1, email: 'test@example.com' },
      JWT_SECRET,
      { expiresIn: '0s' }
    );
    const req = mockReq(`Bearer ${expired}`);
    const res = mockRes();
    const next = vi.fn();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('generateToken', () => {
  it('returns a valid JWT that can be verified', () => {
    const token = generateToken({ userId: 1, email: 'test@example.com' });
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    expect(decoded.userId).toBe(1);
    expect(decoded.email).toBe('test@example.com');
  });
});
