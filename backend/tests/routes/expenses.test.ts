import express from 'express';
import request from 'supertest';

vi.mock('../../src/middleware/auth.js', () => ({
  authenticateToken: (req: any, _res: any, next: any) => {
    req.user = { userId: 1, email: 'test@example.com' };
    next();
  },
  generateToken: vi.fn(),
  JWT_SECRET: 'test-secret',
}));

vi.mock('../../src/services/expenseService.js', () => ({
  listExpenses: vi.fn(),
  getExpense: vi.fn(),
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
  getMonthlyTotal: vi.fn(),
}));

vi.mock('../../src/logger.js', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import expenseRouter from '../../src/routes/expenses';
import * as expenseService from '../../src/services/expenseService';

const app = express();
app.use(express.json());
app.use('/api/expenses', expenseRouter);

const mockedService = vi.mocked(expenseService);

const mockExpense = {
  id: 1,
  userId: 1,
  categoryId: 1,
  amount: 42.5,
  description: 'Groceries',
  date: '2024-03-15',
  createdAt: '2024-03-15T10:00:00Z',
  categoryName: 'Food',
  categoryIcon: 'utensils',
};

describe('GET /api/expenses', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 with list of expenses', async () => {
    mockedService.listExpenses.mockResolvedValue([mockExpense]);

    const res = await request(app).get('/api/expenses');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockExpense]);
    expect(mockedService.listExpenses).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 1 })
    );
  });

  it('returns empty array when no expenses', async () => {
    mockedService.listExpenses.mockResolvedValue([]);

    const res = await request(app).get('/api/expenses');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/expenses/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 with expense', async () => {
    mockedService.getExpense.mockResolvedValue(mockExpense);

    const res = await request(app).get('/api/expenses/1');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockExpense);
  });

  it('returns 404 when expense not found', async () => {
    mockedService.getExpense.mockResolvedValue(null);

    const res = await request(app).get('/api/expenses/999');

    expect(res.status).toBe(404);
  });
});

describe('POST /api/expenses', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 201 with created expense on valid input', async () => {
    mockedService.createExpense.mockResolvedValue(mockExpense);

    const res = await request(app)
      .post('/api/expenses')
      .send({ categoryId: 1, amount: 42.5, description: 'Groceries', date: '2024-03-15' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockExpense);
  });

  it('returns 400 on invalid input', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ amount: -5, description: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid input');
  });

  it('returns 400 on bad date format', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ categoryId: 1, amount: 10, description: 'Test', date: '15/03/2024' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid input');
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({});

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/expenses/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 with updated expense', async () => {
    mockedService.updateExpense.mockResolvedValue({ ...mockExpense, amount: 50 });

    const res = await request(app)
      .put('/api/expenses/1')
      .send({ amount: 50 });

    expect(res.status).toBe(200);
    expect(res.body.amount).toBe(50);
  });

  it('returns 404 when expense not found', async () => {
    mockedService.updateExpense.mockResolvedValue(null);

    const res = await request(app)
      .put('/api/expenses/999')
      .send({ amount: 50 });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/expenses/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 204 on success', async () => {
    mockedService.deleteExpense.mockResolvedValue(true);

    const res = await request(app).delete('/api/expenses/1');

    expect(res.status).toBe(204);
  });

  it('returns 404 when expense not found', async () => {
    mockedService.deleteExpense.mockResolvedValue(false);

    const res = await request(app).delete('/api/expenses/999');

    expect(res.status).toBe(404);
  });
});

describe('GET /api/expenses/monthly-total', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 with total, year, month', async () => {
    mockedService.getMonthlyTotal.mockResolvedValue(150.75);

    const res = await request(app)
      .get('/api/expenses/monthly-total')
      .query({ year: 2024, month: 3 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 150.75, year: 2024, month: 3 });
  });
});
