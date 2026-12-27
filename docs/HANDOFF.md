# KDC handoff (25 December 2026)

Read this file before you change code.

## How to work with the user
- The user is the product owner and is not an expert coder. The PC runs Windows and has little disk space. The test phone is Android.
- Write in Simplified Technical English (ASD-STE100). Use short active sentences and numbered steps. Use one term for one thing.
- Give exact steps. Say where to click and what the screen must show. Ask when a rule is not clear.
- Work in milestones: state the goal and the "done" test, write code and tests, let the user test, fix, then commit to Git.

## 1. Project overview
Kairos Digital Collections (KDC) is a PWA for field collectors in Malawi. It replaces printed collection schedules. It records payments, produces the upload file for the existing loan system, reports arrears and supports reconciliation. The loan system stays the official record. KDC never changes loan balances.
Currency: MWK. Time zone: Africa/Blantyre (UTC+2). Roles: collector, office, manager, admin.

## 2. Progress (version 0.7.0)
| Work | State |
|---|---|
| Milestone 1 Foundation | Done. User tested it. |
| Milestone 2 Login, roles, phone approval, lockout, audit log | Done. User tested it. |
| Milestones 3 to 5: sessions and files, import engine, client matching | Done. User tested them. |
| Milestone 6 Collector assignments and claim lock, with screens | Built. No user test result. |
| User deletion, Stitch staff layout, shared sign-in and lock design | Built through 0.6.2. User reports no errors. |
| Milestone 7: mobile lists, search and "Other payments" master-list search | Built (0.6.3). Collector sessions and claims are limited to profile markets. No user test result. |
| Users and collector tables: icon actions; user detail/activity, edit and reset dialogs | Built (0.6.4). No user test result. |
| Updater `7-update-kdc.bat`, `0-start-kdc.bat` | Tested with PowerShell 7 on Linux only. |
| Milestone 8 Phase 1 acceptance test, two collectors, real phones | Not started |

The latest full backend run had 27 passing tests. After the per-user activity endpoint was added, `tests/test_access.py` had 17 passing tests. The latest frontend production build passes. No screen was viewed in a browser or tested on an Android phone.
Later: Phases 2 to 7 of the specification.

## 3. Decisions and specifications
**Stack**
- `frontend/`: React, TypeScript, Vite, vite-plugin-pwa, plain CSS. No Tailwind and no CDN.
- `backend/`: Python, FastAPI, SQLAlchemy 2, Alembic. Tests use pytest.
- SQLite for development (`backend/kdc.db`). PostgreSQL before go-live. No database-specific features. No Docker for now.

**Conventions**
- API paths start with `/api`. Changing requests need the header `X-KDC: 1` (`frontend/src/api/client.ts` sends it).
- Sessions use httpOnly cookies. No tokens in browser storage. Never cache API data.
- Check permissions with `require_role(...)`. Write each important action with `audit(...)`.
- Money is an integer in tambala (1/100 MWK). Times are stored in UTC.
- Python files use snake_case. React components use PascalCase.
- Raise the version in `backend/app/version.py` for each release. The updater compares it.

**Security**
- Collectors: 6-digit PIN, one approved phone, app lock after 3 minutes, full login each day.
- Staff: password and one-time code, logout after 20 minutes.
- Lockout: 15 minutes after 5 wrong tries, administrator unlock after 10.
- Collectors see only part of the NID and mobile number.

**Design**: dark mode. Follow the user's Stitch files. The sign-in page shows "Kairos Micro Credit Agency"; other screens show "Kairos Digital Collections". Users type the PIN on the keyboard (no keypad). Variables are in `frontend/src/styles/theme.css` (background #0F1412, card #1A211E, primary #1F6B4F, accent #5CC49A, radius 12px). Collector buttons are 48px high or more.

**Business rules**
- Session files: loan book, batch collection file, schedule report, arrears list. The master client list has its own page. All are .csv.
- No import after a session starts. One active session for each market and date.
- The loan book is the authority for balances, arrears and end dates. The schedule report gives who is due today and the mobile numbers.
- The batch file holds all active loans. Link by Loan ID and National ID.
- Link schedule and arrears rows by Group and cleaned name. Never guess. Staff confirm uncertain rows.
- A client on the schedule and the arrears list is an arrears client only.
- National IDs are not unique in the master list.
- Lists: Scheduled today, Unscheduled, Arrears recovery.
- A payment can be below or above the expected amount, but never above the balance. The amount to confirm is the smaller of expected and balance.
- First claim wins. A claimed client leaves the lists of other collectors.
- Payment methods: Cash, Airtel Money, TNM Mpamba, Bank Transfer. Digital payments need a unique reference.
- The ledger does not floor arrears at 0. The upload file keeps the batch file values.
- Three dates: collection, payment, confirmation.
- Corrections: the collector requests with a reason, office or manager approves, the original stays. After the batch file exists, a manager must approve.
- End of day: compare expected and actual by method, record differences, lock the day.
- Outputs, paid clients only: (1) upload file with exactly the 12 batch columns; (2) office file with the payment type; (3) arrears-paid file (NID, Loan ID can be blank); (4) office review file for unknown payers.
- Commissions stay separate. Default for a loan of exactly MWK 500,000 is MWK 2,000.

## 4. Files to read first
- `frontend/src/App.tsx`: routes by role, lock and logout timers.
- `frontend/src/pages/`: `AuthLayout.tsx`, `Login.tsx`, `Lock.tsx`, `Shell.tsx` (staff layout and icons), `Admin.tsx`, `Office.tsx`, `Sessions.tsx`, `Import.tsx`, `Collect.tsx`
- `frontend/src/api/client.ts`, `frontend/src/styles/theme.css`
- `backend/app/api/`: `auth.py`, `admin.py`, `sessions.py`, `collect.py`
- `backend/app/importer.py` (`build()` links the files, `save()` writes rows at session start), `file_checks.py`, `deps.py`, `security.py`, `models/`
- `backend/tests/`: run `5-run-backend-tests.bat`.
- Put the specification v1.4, the screen checklist and the Stitch files in `docs/`. Never commit client data, `.env`, `kdc.db` or `backend/storage/`.

## 5. Open issues
- No Limbe loan book. The file sent with that name was a copy of the schedule report. Limbe sessions cannot start without it.
- Collectors now see only open sessions in their profile markets. The server also checks the market on client-list, claim and release requests. The user approved this rule; field testing is still needed.
- Release is not yet blocked after a payment, because payments do not exist.
- If a name differs between the loan book and the arrears list, the client can stay in both lists.
- A manager-only cancel after the first transaction is not built.
- `npm audit` showed 8 vulnerabilities (1 high, 1 critical). Examine them before go-live. Do not use `npm audit fix --force`.
- Later: fingerprint unlock and HTTPS, offline mode, PostgreSQL, data retention rules (Malawi law), two-week parallel run.
- The meaning of `R/A` in the Installment column is unknown. Copy the value as it is.
- A deleted user stays in the database. The username cannot be used again.
- Administrators can do everything, with all office and collector pages and all markets (user decision, 0.6.6). Do not limit administrators. "Other payments" search needs 3 characters and returns 20 names at most.
- The sign-in page sends the user type. The server rejects a different type after it checks the PIN, or the password and code.


## 6. Next task
Version 0.7.0 adds Phase 2: transaction cards (`backend/app/api/payments.py`, `models/payment.py`, `frontend/src/pages/PaymentCard.tsx`, `tests/test_payments.py`). The user has not tested it.
- Not built in Phase 2: draft cards, corrections and reversals, offline mode.
- Office staff cannot cancel a session with payments. Managers and administrators can.
1. Get the user's test result and fix errors.
2. Then Phase 3: arrears report, other unscheduled payments, commission. Arrears payments must stay out of the batch file.

## Version 0.8.0 (25 December 2026)
- Merged the Copilot Stitch work (0.6.6) with Phase 2 payments (0.7.0). The collector screen now saves real payments.
- Done from HANDOFF-2026-12-25-2138: transaction card (`TransactionModal.tsx`), arrears card, activity log (`ActivityLog.tsx`, PDF from `backend/app/pdf.py`), no table row search, confirmation dialogs, "Not paid".
- Not yet done: draft cards, corrections, Phase 3 (arrears report, other payments, commission), Cloudflare tunnel support.
