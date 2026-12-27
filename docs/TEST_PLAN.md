# Test Plan

## Test environment

- `APP_ENV=test`
- `DATABASE_URL=sqlite:///./test.db`
- Temporary `STORAGE_DIR`
- Tests use fictional data
- Test setup is in `backend/tests/conftest.py`

Do not use `backend/kdc.db` or live customer records in routine tests.

## Commands

### Backend tests

```bat
5-run-backend-tests.bat
```

Or:

```bat
cd backend
.venv\Scripts\python.exe -m pytest
```

### Frontend build

```bat
cd frontend
npm run build
```

This runs strict TypeScript checking and Vite build.

### Development

- Backend: `2-start-backend.bat`
- Frontend: `4-start-frontend.bat`
- Backend setup: `1-setup-backend.bat`
- Frontend setup: `3-setup-frontend.bat`

### Not available

- Frontend test runner
- Backend lint command
- Frontend lint command
- E2E test runner
- CI workflow

## Existing backend test areas

| File | Coverage |
|---|---|
| `test_access.py` | Login, lockout, TOTP, phone approval, roles, inactivity |
| `test_sessions.py` | Session lifecycle, uploads, date and market validation |
| `test_import.py` | CSV linking, overlap, summary, amounts |
| `test_matching.py` | Confirm, reuse, and remove matches |
| `test_claims.py` | Claims, market restrictions, releases, visibility |
| `test_payments.py` | Balance, receipts, references, reconciliation |
| `test_log.py` | Audit filtering, PDF, not-paid |
| `test_health.py` | Health and database status |

## Critical workflow matrix

| Workflow | Required cases |
|---|---|
| Login | Valid/invalid credentials, wrong role, wrong TOTP, locked account, approved/unapproved phone |
| Lockout | 5 temporary failures, 10 administrative failures, unlock, reset, disable |
| Session | Duplicate, missing files, wrong market/date, start, cancel, paid cancellation |
| CSV | Exact headers, extra/missing columns, null bytes, encoding, duplicate and blank rows |
| Matching | Unique match, ambiguous match, invalid target, reuse, removal |
| Claim | First claim wins, repeated claim, different collector, market mismatch, payment-protected release |
| Payment | Below/equal/above balance, cumulative balance, duplicate receipt, duplicate reference |
| Not-paid | Before/after claim, after payment, repeated mark |
| Reconciliation | Totals, disbursements, transfers, expenses, commissions, overage, shortage |
| Audit | Day/user/action filter, PDF/CSV export, update/delete rejection |
| Device | Register, approve, remove, revoked phone |

## Unit requirements

Test PIN/password validation, TOTP behavior, token hashing, CSV parsing, name normalization, tambala conversion, commission, reconciliation, remaining balance, and UTC/Blantyre date conversion.

## Integration requirements

Use FastAPI `TestClient` and a fresh database for authentication, role enforcement, foreign keys, unique constraints, transaction rollback, file storage, payment concurrency, and audit export.

Use deterministic fictional values.

## End-to-end requirements

No E2E framework exists. Manual or future automated smoke tests must:

1. Start backend and frontend.
2. Confirm system status shows OK.
3. Login with each role.
4. Create and start a fictional session.
5. Confirm or reject a match.
6. Claim and release a client.
7. Record and duplicate payment attempts.
8. Mark not-paid.
9. Save reconciliation.
10. Export audit CSV and PDF.
11. Verify lock and logout behavior.
12. Repeat collector work on Android.

## Security and data integrity tests

- Mutations without `X-KDC: 1`
- Wrong role access
- Wrong market access
- Expired or revoked sessions
- Revoked devices
- Audit/payment update and delete attempts
- Uploaded-name path traversal
- Duplicate receipt/reference/claim
- Payment above remaining balance
- Foreign-key and transaction rollback

## Regression procedure

Backend: `cd backend && .venv\Scripts\python.exe -m pytest`

Frontend: `cd frontend && npm run build`

Run the relevant pytest file first for focused changes, then the complete suite for connected behavior.
