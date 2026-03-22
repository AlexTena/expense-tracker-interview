import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { Dashboard } from '../../src/pages/Dashboard';
import type { Expense, MonthlyTotal } from '../../src/types';

const mockExpenses: Expense[] = [
  {
    id: 1, userId: 1, categoryId: 1, amount: 50, description: 'Groceries',
    date: '2024-03-15', createdAt: '2024-03-15T10:00:00Z', categoryName: 'Food', categoryIcon: 'utensils',
  },
  {
    id: 2, userId: 1, categoryId: 2, amount: 30, description: 'Bus pass',
    date: '2024-03-14', createdAt: '2024-03-14T10:00:00Z', categoryName: 'Transport', categoryIcon: 'car',
  },
];

const mockMonthlyTotal: MonthlyTotal = { total: 80, year: 2024, month: 3 };
const mockLastMonthTotal: MonthlyTotal = { total: 100, year: 2024, month: 2 };

const mockDeleteMutate = vi.fn();

vi.mock('../../src/hooks/useExpenses', () => ({
  useExpenses: () => ({ data: mockExpenses, isLoading: false }),
  useMonthlyTotal: (year?: number, month?: number) => {
    if (year && month) {
      return { data: mockLastMonthTotal, isLoading: false };
    }
    return { data: mockMonthlyTotal, isLoading: false };
  },
  useDeleteExpense: () => ({ mutate: mockDeleteMutate }),
}));

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Dashboard onEditExpense={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Dashboard', () => {
  it('renders monthly spending total', () => {
    renderDashboard();
    expect(screen.getByText('$80.00')).toBeInTheDocument();
  });

  it('renders total expenses count', () => {
    renderDashboard();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('renders average per expense', () => {
    renderDashboard();
    expect(screen.getByText('$40.00')).toBeInTheDocument();
  });

  it('renders recent expenses', () => {
    renderDashboard();
    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(screen.getByText('Bus pass')).toBeInTheDocument();
  });

  it('renders percent change vs last month', () => {
    renderDashboard();
    expect(screen.getByText(/20.0% vs last month/)).toBeInTheDocument();
  });
});
