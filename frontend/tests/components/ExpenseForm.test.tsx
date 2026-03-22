import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExpenseForm } from '../../src/components/ExpenseForm';
import type { Expense } from '../../src/types';

vi.mock('../../src/hooks/useCategories', () => ({
  useCategories: () => ({
    data: [
      { id: 1, name: 'Food', icon: 'utensils' },
      { id: 2, name: 'Transport', icon: 'car' },
      { id: 3, name: 'Utilities', icon: 'zap' },
    ],
  }),
}));

const defaultProps = {
  onSubmit: vi.fn(),
  onCancel: vi.fn(),
};

const mockExpense: Expense = {
  id: 1,
  userId: 1,
  categoryId: 2,
  amount: 55.0,
  description: 'Taxi ride',
  date: '2024-03-15',
  createdAt: '2024-03-15T10:00:00Z',
  categoryName: 'Transport',
  categoryIcon: 'car',
};

describe('ExpenseForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty form for create mode', () => {
    render(<ExpenseForm {...defaultProps} />);

    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });

  it('renders pre-filled form in edit mode', () => {
    render(<ExpenseForm {...defaultProps} initialData={mockExpense} />);

    expect(screen.getByLabelText('Amount')).toHaveValue(55);
    expect(screen.getByLabelText('Description')).toHaveValue('Taxi ride');
    expect(screen.getByLabelText('Date')).toHaveValue('2024-03-15');
    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument();
  });

  it('shows validation error for empty description', async () => {
    render(<ExpenseForm {...defaultProps} />);
    const user = userEvent.setup();

    await user.clear(screen.getByLabelText('Amount'));
    await user.type(screen.getByLabelText('Amount'), '10');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('shows validation error for amount <= 0', async () => {
    render(<ExpenseForm {...defaultProps} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Description'), 'Test');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByText('Amount must be greater than 0')).toBeInTheDocument();
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with form data on valid submission', async () => {
    const onSubmit = vi.fn();
    render(<ExpenseForm {...defaultProps} onSubmit={onSubmit} />);
    const user = userEvent.setup();

    await user.clear(screen.getByLabelText('Amount'));
    await user.type(screen.getByLabelText('Amount'), '25.50');
    await user.type(screen.getByLabelText('Description'), 'Lunch');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 25.5,
        description: 'Lunch',
      })
    );
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const onCancel = vi.fn();
    render(<ExpenseForm {...defaultProps} onCancel={onCancel} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalled();
  });

  it('disables submit and shows Saving when isLoading', () => {
    render(<ExpenseForm {...defaultProps} isLoading={true} />);
    const button = screen.getByRole('button', { name: 'Saving...' });
    expect(button).toBeDisabled();
  });

  it('rejects whitespace-only description', async () => {
    render(<ExpenseForm {...defaultProps} />);
    const user = userEvent.setup();

    await user.clear(screen.getByLabelText('Amount'));
    await user.type(screen.getByLabelText('Amount'), '10');
    await user.type(screen.getByLabelText('Description'), '   ');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('shows multiple validation errors at once', async () => {
    render(<ExpenseForm {...defaultProps} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByText('Amount must be greater than 0')).toBeInTheDocument();
    expect(screen.getByText('Description is required')).toBeInTheDocument();
  });
});
