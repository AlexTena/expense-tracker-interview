# Audit Findings — Critical & High Priority Bugs

---

## CRITICAL

### 1. CORS allows all origins
**File:** `backend/src/index.ts:12`
```ts
app.use(cors());
```
Any website can make authenticated API requests on behalf of a logged-in user. Should restrict to the frontend origin.

---

### 2. Orphaned auth token in localStorage
**File:** `frontend/src/hooks/useAuth.ts:26-27`

When the stored user JSON is corrupted, the catch block sets `isAuthenticated: false` but leaves the token in localStorage. All subsequent API requests still send the invalid token via the Authorization header.

```ts
} catch {
  setAuthState({ user: null, isAuthenticated: false, isLoading: false });
  // token is never cleared from localStorage
}
```

---

### 3. Dashboard delete has no error feedback
**File:** `frontend/src/pages/Dashboard.tsx:114`

```ts
onDelete={(id) => deleteExpense.mutate(id)}
```

If the delete API call fails, the user gets no feedback. The error is silently swallowed.

---

### 4. Missing numeric ID validation on route params
**File:** `backend/src/routes/expenses.ts:67, 108, 133`

```ts
const id = Number(req.params.id);
```

`Number('abc')` returns `NaN`, which gets passed to the database query. Should validate and return 400 for non-numeric IDs.

---

### 5. Categories endpoint has no auth
**File:** `backend/src/routes/categories.ts:8`

The categories route has no `authenticateToken` middleware, unlike all other data endpoints. Exposes application structure to unauthenticated users.

---

## HIGH

### 6. N+1 query in CSV import
**File:** `backend/src/services/importService.ts:357`

`matchCategory()` runs a database query for every row in the CSV:

```ts
for (let i = 0; i < dataRows.length; i++) {
  const categoryMatch = await matchCategory(catStr); // DB query per row
}
```

A 1000-row CSV triggers 1000+ queries. Categories should be fetched once and cached.

---

### 7. updateExpense fetches result without userId check
**File:** `backend/src/services/expenseService.ts:91`

After updating with `where({ id, userId })`, the result is fetched with only `where({ id })`:

```ts
await db('expenses').where({ id, userId }).update(params);
const expense = await db('expenses').where({ id }).first<Expense>();
```

Should be `where({ id, userId })` for consistency.

---

### 8. No file size check before reading CSV
**File:** `frontend/src/components/ImportWizard.tsx:72`

```ts
reader.readAsText(file);
```

No size limit. A multi-hundred-MB file will be read entirely into memory, freezing the browser tab.

---

### 9. No custom date range validation
**File:** `frontend/src/pages/Expenses.tsx:54-56`

Users can select an end date before the start date. No warning is shown — the query just returns empty results silently.

---

### 10. Missing FK constraint on import_history.sessionId
**File:** `backend/src/db/migrations/002_import_sessions.ts:24`

```ts
table.integer('sessionId').notNullable();
```

No foreign key reference to `import_sessions`. Allows orphaned records if a session is deleted.

---

### 11. Missing indexes on frequently queried columns
**File:** `backend/src/db/migrations/001_initial.ts`

`expenses.userId`, `expenses.categoryId`, and `expenses.date` are used in WHERE/JOIN/ORDER BY clauses but have no indexes. Will cause full table scans as data grows.

---

### 12. Import session race condition
**File:** `backend/src/services/importService.ts:407-473`

`updateRow` and `skipRow` read the session JSON, modify it in memory, recalculate counts, then write it back. Concurrent requests can overwrite each other's changes, corrupting row counts.

---

### 13. Column mapping not validated against CSV headers
**File:** `backend/src/services/importService.ts:349`

```ts
const dateStr = row[headerIndex[mapping.date]] || '';
```

If `mapping.date` refers to a column that doesn't exist in the CSV, `headerIndex[mapping.date]` is `undefined`, and every row silently fails validation instead of returning a clear error.

---

### 14. No error boundary in frontend
**File:** `frontend/src/App.tsx`

No React Error Boundary wraps the app. A single component render error crashes the entire UI with no recovery path.

---

### 15. ExpenseForm fails silently when categories don't load
**File:** `frontend/src/components/ExpenseForm.tsx:13`

```ts
const { data: categories } = useCategories();
```

If the categories query fails, the dropdown renders empty with no error message. The user sees a broken form with no explanation.

---

### 16. Stored JSON parsed without error handling
**File:** `backend/src/services/importService.ts:422, 491, 547`

```ts
const parsedRows: ParsedRow[] = JSON.parse(session.parsedRows);
```

If stored JSON is corrupted, this throws an unhandled error. Should be wrapped in try-catch.

---

## Summary

| Severity | Count | Key Areas |
|----------|-------|-----------|
| Critical | 5 | CORS, auth state, silent errors, input validation |
| High | 11 | Performance (N+1), data integrity, missing validation, error handling |
