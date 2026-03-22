import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { Expenses } from '../../src/pages/Expenses';
import type { Expense } from '../../src/types';

const mockExpenses: Expense[] = [
  {
    id: 1, userId: 1, categoryId: 1, amount: 42.5, description: 'Grocery shopping',
    date: '2024-03-15', createdAt: '2024-03-15T10:00:00Z', categoryName: 'Food', categoryIcon: 'utensils',
  },
];

const mockMutate = vi.fn();
const mockDeleteMutate = vi.fn();

vi.mock('../../src/hooks/useExpenses', () => ({
  useExpenses: () => ({ data: mockExpenses, isLoading: false }),
  useCreateExpense: () => ({ mutate: mockMutate, isPending: false }),
  useUpdateExpense: () => ({ mutate: mockMutate, isPending: false }),
  useDeleteExpense: () => ({ mutate: mockDeleteMutate, isPending: false }),
}));

vi.mock('../../src/hooks/useCategories', () => ({
  useCategories: () => ({
    data: [
      { id: 1, name: 'Food', icon: 'utensils' },
      { id: 2, name: 'Transport', icon: 'car' },
    ],
  }),
}));

function renderExpenses() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Expenses />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Expenses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders expense list', () => {
    renderExpenses();
    expect(screen.getByText('Grocery shopping')).toBeInTheDocument();
    expect(screen.getByText('$42.50')).toBeInTheDocument();
  });

  it('opens create modal when Add Expense is clicked', async () => {
    renderExpenses();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /add expense/i }));

    expect(screen.getByText('Add Expense', { selector: 'h3' })).toBeInTheDocument();
  });

  it('opens edit modal when edit is triggered', async () => {
    renderExpenses();
    const user = userEvent.setup();

    await user.click(screen.getByTitle('Edit'));

    expect(screen.getByText('Edit Expense')).toBeInTheDocument();
  });

  it('shows delete confirmation when delete is triggered', async () => {
    renderExpenses();
    const user = userEvent.setup();

    await user.click(screen.getByTitle('Delete'));

    expect(screen.getByText(/are you sure you want to delete/i)).toBeInTheDocument();
  });

  it('dismisses delete confirmation on cancel', async () => {
    renderExpenses();
    const user = userEvent.setup();

    await user.click(screen.getByTitle('Delete'));
    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/are you sure/i)).not.toBeInTheDocument();
  });
});
