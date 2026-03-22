# Testing Plan

---

# Frontend

Tools: Vitest + React Testing Library + user-event

API calls mocked via `vi.mock` on hook/api modules. No real backend needed.

---

## 1. Login Page (`Login.tsx`) — Critical Path

**File:** `tests/pages/Login.test.tsx`

### Tests:
- Renders sign-in form by default (email, password, submit button)
- Calls `onLogin` with email/password on form submit
- Switches to register mode when "Register" link is clicked
- Calls `onRegister` with email/password when in register mode
- Displays error message when `loginError` is provided
- Displays error message when `registerError` is provided
- Submit button is disabled and shows "Loading..." when `isLoginPending` is true
- Submit button is disabled and shows "Loading..." when `isRegisterPending` is true

---

## 2. ExpenseList (`ExpenseList.tsx`) — Core Component

**File:** `tests/components/ExpenseList.test.tsx`

### Tests:
- Renders empty state message when expenses array is empty
- Renders list of expenses with description, amount, category, and date
- Calls `onEdit` with the expense when edit button is clicked
- Calls `onDelete` with the expense id when delete button is clicked
- Formats dates correctly (no off-by-one from timezone)

---

## 3. ExpenseForm (`ExpenseForm.tsx`) — Core Component

**File:** `tests/components/ExpenseForm.test.tsx`

Mock `useCategories` to return a fixed list of categories.

### Tests:
- Renders empty form with default values for create mode
- Renders pre-filled form when `initialData` is provided (edit mode)
- Shows validation error when submitting with empty description
- Shows validation error when submitting with amount <= 0
- Calls `onSubmit` with form data on valid submission
- Calls `onCancel` when cancel button is clicked
- Submit button shows "Create" in create mode, "Update" in edit mode
- Submit button disabled and shows "Saving..." when `isLoading` is true

---

## 4. Expenses Page (`Expenses.tsx`) — Happy Path Integration

**File:** `tests/pages/Expenses.test.tsx`

Mock the expense hooks (`useExpenses`, `useCreateExpense`, `useUpdateExpense`, `useDeleteExpense`) and `useCategories`.

### Tests:
- Renders expense list from mocked data
- Shows loading state while expenses are fetching
- Opens create modal when "Add Expense" button is clicked
- Opens edit modal when edit is triggered on an expense
- Shows delete confirmation modal when delete is triggered
- Dismisses delete confirmation on cancel

---

## 5. Dashboard Page (`Dashboard.tsx`) — Happy Path

**File:** `tests/pages/Dashboard.test.tsx`

Mock `useExpenses`, `useMonthlyTotal`, `useDeleteExpense`.

### Tests:
- Renders monthly spending stat card with formatted total
- Renders total expenses count
- Renders average per expense
- Renders recent expenses list (up to 5)
- Renders percent change vs last month

---

## 6. Modal (`Modal.tsx`) — Utility Component

**File:** `tests/components/Modal.test.tsx`

### Tests:
- Renders nothing when `isOpen` is false
- Renders title and children when `isOpen` is true
- Calls `onClose` when X button is clicked
- Calls `onClose` when Escape key is pressed

---

## Frontend — Out of Scope (for now)
- Import wizard (`ImportWizard.tsx`, `Import.tsx`) — multi-step flow, lower priority
- Layout/navigation — mostly static UI
- API client (`client.ts`) — unit testing fetch wrappers has low ROI
- `useAuth` hook — tested indirectly through Login page tests
- CategoryIcon — trivial rendering

---
---

# Backend

Tools: Vitest + Supertest

Services are mocked via `vi.mock` for route-level integration tests. Pure utility functions are tested directly as unit tests.

---

## 7. Auth Routes (`routes/auth.ts`) — Integration Tests, Critical Path

**File:** `tests/routes/auth.test.ts`

Mock `authService` (`register`, `login`). Use supertest against the Express app.

### Tests:
- POST `/api/auth/register` — returns 201 with user and token on success
- POST `/api/auth/register` — returns 400 on invalid email
- POST `/api/auth/register` — returns 400 when password is too short (< 6 chars)
- POST `/api/auth/register` — returns 409 when email is already registered
- POST `/api/auth/login` — returns 200 with user and token on success
- POST `/api/auth/login` — returns 400 on invalid input
- POST `/api/auth/login` — returns 401 on wrong credentials

---

## 8. Expense Routes (`routes/expenses.ts`) — Integration Tests, Critical Path

**File:** `tests/routes/expenses.test.ts`

Mock `expenseService` and `authenticateToken` middleware (inject a fake user). Use supertest against the Express app.

### Tests:
- GET `/api/expenses` — returns 200 with list of expenses
- GET `/api/expenses` — returns 401 without auth token
- POST `/api/expenses` — returns 201 with created expense on valid input
- POST `/api/expenses` — returns 400 on invalid input (missing fields, bad date format)
- PUT `/api/expenses/:id` — returns 200 with updated expense
- PUT `/api/expenses/:id` — returns 404 when expense not found
- DELETE `/api/expenses/:id` — returns 204 on success
- DELETE `/api/expenses/:id` — returns 404 when expense not found
- GET `/api/expenses/monthly-total` — returns 200 with total, year, month

---

## 9. Import Service — Pure Functions (Unit Tests)

**File:** `tests/services/importService.test.ts`

These are pure functions that can be tested directly without mocking the database. They are not exported from importService.ts, so we'll extract testable logic or test them indirectly. Since they are private, we test via the module's exported behavior, or re-export them for testing.

**Alternative approach:** Test the utility logic inline by extracting into a separate `importUtils.ts` if needed. For now, we can test the key parsing functions by importing the module and testing the exported functions that use them.

**Simpler approach:** Export the pure helpers from importService and unit test them directly.

### Tests (pure function unit tests):
- `parseDate` — parses YYYY-MM-DD format
- `parseDate` — parses MM/DD/YYYY format
- `parseDate` — parses DD-MM-YYYY format
- `parseDate` — returns null for invalid date string
- `parseAmount` — parses plain number
- `parseAmount` — strips currency symbols ($, €, £)
- `parseAmount` — handles negative amounts in parentheses e.g. (50.00)
- `parseAmount` — returns null for non-numeric strings
- `detectDelimiter` — detects comma
- `detectDelimiter` — detects semicolon
- `detectDelimiter` — detects tab
- `parseCsvLine` — splits simple comma-separated values
- `parseCsvLine` — handles quoted fields with commas inside
- `parseCsvLine` — handles escaped quotes (doubled)
- `suggestMapping` — maps "date", "amount", "description" headers
- `suggestMapping` — maps alternative header names (e.g. "cost" → amount)
- `validateRow` — returns no errors for valid row
- `validateRow` — returns error for missing date
- `validateRow` — returns error for amount <= 0
- `validateRow` — returns error for empty description

---

## 10. Auth Middleware (`middleware/auth.ts`) — Unit Tests

**File:** `tests/middleware/auth.test.ts`

### Tests:
- `authenticateToken` — calls next() with valid JWT token
- `authenticateToken` — returns 401 when no token provided
- `authenticateToken` — returns 403 when token is invalid/expired
- `generateToken` — returns a valid JWT string that can be verified

---

## Backend — Out of Scope (for now)
- Import routes — complex multi-step flow, lower priority
- Database integration tests — would require test DB setup, high complexity
- `expenseService` / `authService` with real DB — covered indirectly by route integration tests with mocked services
- Logger — no meaningful behavior to test
- Categories route — single read-only endpoint, trivial
