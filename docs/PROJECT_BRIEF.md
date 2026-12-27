# Project Brief

## 1. Project identity

- Project name: Kairos Digital Collections (KDC)
- Current version: `0.8.0`
- Status: Local Windows/PWA application with backend, frontend, migrations, and pytest coverage
- Currency: Malawi kwacha (MWK)
- Display timezone: Africa/Blantyre (UTC+2)
- Storage: SQLite locally; PostgreSQL support is optional and not verified in a live deployment

## 2. Application purpose

KDC supports collection sessions. It imports loan, batch, schedule, arrears, and master-client CSV files; identifies likely client matches; assigns collection work; records payments and not-paid outcomes; records reconciliation; and provides an audit trail.

The loan system remains the official record. The audit found no external loan-system integration.

## 3. Users and roles

| Role | Implemented capabilities |
|---|---|
| Collector | Uses an approved phone, sees open sessions in permitted markets, claims clients, records payments, marks not-paid, and saves reconciliation |
| Office staff | Creates sessions, uploads CSV files, reviews matches, manages master lists, views payments and claims, and releases unprotected claims |
| Management | Receives office permissions and can cancel paid sessions |
| Administrator | Receives collector and office capabilities; manages users and devices; views and exports the audit log |

Frontend role routing is presentation. FastAPI route dependencies enforce authorization.

## 4. Main workflows

1. An administrator creates users and approves collector phones.
2. Office staff creates a session for a market and date.
3. Staff uploads loan book, batch, schedule, arrears, and optionally master-client data.
4. KDC validates CSV structure and builds a review summary.
5. Staff confirms ambiguous matches.
6. Staff starts the session and creates session client records.
7. Collectors view open sessions in permitted markets and claim clients.
8. Collectors record payments or not-paid outcomes.
9. Collectors save reconciliation entries.
10. Administrators review and export audit activity.

## 5. Functional scope

- Cookie login, PIN/password, TOTP, lockout, and device approval
- User, collector profile, phone, and account administration
- Session create, cancel, upload, download, and start
- CSV validation and name matching
- Master client list management
- Collector claims and market restrictions
- Confirmed immutable payments
- Not-paid records
- Collector reconciliation
- Audit reporting and PDF/CSV export

## 6. Constraints

- Development is Windows-oriented and uses SQLite.
- The application must remain compatible with SQLite and PostgreSQL.
- Times are stored in UTC and displayed in Africa/Blantyre.
- Money is integer tambala.
- The browser must not cache API client or payment data.
- `.env`, databases, uploaded client files, and secrets must not be committed.
- Docker is optional and not required for normal development.

## 7. Success criteria

- Backend pytest suite passes against the test SQLite database.
- Frontend TypeScript check and Vite build pass.
- A fictional session can be imported, reviewed, started, claimed, and collected.
- Ambiguous matches require explicit staff confirmation.
- First claim wins at both route and database levels.
- Payments cannot exceed remaining balance and cannot be changed or deleted.
- Collectors cannot view unapproved markets or another collector's claimed client.
- Important actions appear in the immutable audit log.

## 8. Out of scope

- External loan-system integration
- Payment corrections or reversals
- Draft cards
- Offline-first synchronization
- SMS or payment gateway integration
- Production hosting setup
- Verified PostgreSQL go-live
- Data-retention automation

Corrections and reversals are mentioned in handoff material but are not implemented.

## 9. Open questions

- Approved commission table
- Approved reconciliation overage and shortage rules
- PostgreSQL versus SQLite for go-live
- Data-retention period
- Production CORS, hosting, TLS, and backup process
