import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExpenseList } from '../../src/components/ExpenseList';
import type { Expense } from '../../src/types';

const mockExpenses: Expense[] = [
  {
    id: 1,
    userId: 1,
    categoryId: 1,
    amount: 42.5,
    description: 'Grocery shopping',
    date: '2024-03-15',
    createdAt: '2024-03-15T10:00:00Z',
    categoryName: 'Food',
    categoryIcon: 'utensils',
  },
  {
    id: 2,
    userId: 1,
    categoryId: 2,
    amount: 120.0,
    description: 'Electric bill',
    date: '2024-03-10',
    createdAt: '2024-03-10T10:00:00Z',
    categoryName: 'Utilities',
    categoryIcon: 'zap',
  },
];

const defaultProps = {
  expenses: mockExpenses,
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};

describe('ExpenseList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state when no expenses', () => {
    render(<ExpenseList expenses={[]} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText(/no expenses found/i)).toBeInTheDocument();
  });

  it('renders expenses with description, amount, category, and date', () => {
    render(<ExpenseList {...defaultProps} />);

    expect(screen.getByText('Grocery shopping')).toBeInTheDocument();
    expect(screen.getByText('$42.50')).toBeInTheDocument();
    expect(screen.getByText(/Food/)).toBeInTheDocument();
    expect(screen.getByText(/Mar 15, 2024/)).toBeInTheDocument();

    expect(screen.getByText('Electric bill')).toBeInTheDocument();
    expect(screen.getByText('$120.00')).toBeInTheDocument();
  });

  it('calls onEdit with the expense when edit button is clicked', async () => {
    const onEdit = vi.fn();
    render(<ExpenseList {...defaultProps} onEdit={onEdit} />);
    const user = userEvent.setup();

    const editButtons = screen.getAllByTitle('Edit');
    await user.click(editButtons[0]);

    expect(onEdit).toHaveBeenCalledWith(mockExpenses[0]);
  });

  it('calls onDelete with expense id when delete button is clicked', async () => {
    const onDelete = vi.fn();
    render(<ExpenseList {...defaultProps} onDelete={onDelete} />);
    const user = userEvent.setup();

    const deleteButtons = screen.getAllByTitle('Delete');
    await user.click(deleteButtons[0]);

    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('formats dates correctly without timezone off-by-one', () => {
    render(<ExpenseList {...defaultProps} />);
    expect(screen.getByText(/Mar 15, 2024/)).toBeInTheDocument();
    expect(screen.getByText(/Mar 10, 2024/)).toBeInTheDocument();
  });

  it('renders the correct number of list items', () => {
    render(<ExpenseList {...defaultProps} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
  });

  it('formats whole number amounts with two decimals', () => {
    const expenses = [{
      ...mockExpenses[0],
      amount: 100,
    }];
    render(<ExpenseList expenses={expenses} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });
});
