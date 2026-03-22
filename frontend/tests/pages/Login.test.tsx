import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Login } from '../../src/pages/Login';
import { ApiError } from '../../src/api/client';

const defaultProps = {
  onLogin: vi.fn(),
  onRegister: vi.fn(),
  loginError: null,
  registerError: null,
  isLoginPending: false,
  isRegisterPending: false,
};

function renderLogin(overrides = {}) {
  return render(<Login {...defaultProps} {...overrides} />);
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders sign-in form by default', () => {
    renderLogin();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('calls onLogin with email and password on submit', async () => {
    const onLogin = vi.fn();
    renderLogin({ onLogin });
    const user = userEvent.setup();

    await user.type(screen.getByPlaceholderText('Email address'), 'test@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(onLogin).toHaveBeenCalledWith({ email: 'test@example.com', password: 'password123' });
  });

  it('switches to register mode', async () => {
    renderLogin();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByText('Create your account')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
  });

  it('calls onRegister when in register mode', async () => {
    const onRegister = vi.fn();
    renderLogin({ onRegister });
    const user = userEvent.setup();

    await user.click(screen.getByText('Register'));
    await user.type(screen.getByPlaceholderText('Email address'), 'new@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'newpass');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(onRegister).toHaveBeenCalledWith({ email: 'new@example.com', password: 'newpass' });
  });

  it('displays login error message', () => {
    renderLogin({ loginError: new ApiError('Invalid credentials', 401) });
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('displays register error message', async () => {
    renderLogin({ registerError: new ApiError('Email already exists', 409) });
    const user = userEvent.setup();

    await user.click(screen.getByText('Register'));

    expect(screen.getByText('Email already exists')).toBeInTheDocument();
  });

  it('disables submit button and shows loading when login is pending', () => {
    renderLogin({ isLoginPending: true });
    const button = screen.getByRole('button', { name: 'Loading...' });
    expect(button).toBeDisabled();
  });

  it('disables submit button and shows loading when register is pending', async () => {
    renderLogin({ isRegisterPending: true });
    const user = userEvent.setup();

    await user.click(screen.getByText('Register'));

    const button = screen.getByRole('button', { name: 'Loading...' });
    expect(button).toBeDisabled();
  });

  it('displays generic message for non-ApiError', () => {
    renderLogin({ loginError: new Error('network failure') });
    expect(screen.getByText('An error occurred')).toBeInTheDocument();
  });

  it('toggles back from register to sign-in mode', async () => {
    renderLogin();
    const user = userEvent.setup();

    await user.click(screen.getByText('Register'));
    expect(screen.getByText('Create your account')).toBeInTheDocument();

    await user.click(screen.getByText('Sign in'));
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
  });
});
