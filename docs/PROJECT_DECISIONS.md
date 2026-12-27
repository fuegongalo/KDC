# Project Decisions

## Established decisions

| ID | Decision | Evidence | Status |
|---|---|---|---|
| DEC-001 | React, TypeScript, Vite, and PWA | `frontend/package.json`, `frontend/vite.config.ts` | Established |
| DEC-002 | Python, FastAPI, SQLAlchemy, Pydantic, Alembic | Backend manifests and source | Established |
| DEC-003 | SQLite for development and tests | `backend/app/config.py`, `backend/tests/conftest.py` | Established |
| DEC-004 | PostgreSQL compatibility is required | README and optional PostgreSQL requirements | Established; deployment unverified |
| DEC-005 | Money uses integer tambala | Models and payment routes | Established |
| DEC-006 | Store UTC times and display Africa/Blantyre | Backend and frontend date code | Established |
| DEC-007 | Never cache API client or payment data | Vite and FastAPI no-store behavior | Established |
| DEC-008 | HTTP-only session cookies | Backend auth and frontend fetch wrapper | Established |
| DEC-009 | Protected mutations require `X-KDC: 1` | Route dependency and API wrapper | Established |
| DEC-010 | Enforce roles on the backend | `backend/app/deps.py` | Established |
| DEC-011 | Administrators can perform collector and office actions | Collector route dependencies and tests | Established |
| DEC-012 | First claim wins | `Assignment.session_client_id` unique constraint | Established |
| DEC-013 | Loan book is authoritative for balances and dates | `backend/app/importer.py` | Established |
| DEC-014 | Arrears takes precedence over schedule | `importer.build()` | Established |
| DEC-015 | Uncertain matches require staff confirmation | `confirm_match()` | Established |
| DEC-016 | Payments cannot be edited or deleted | SQLAlchemy event guards | Established |
| DEC-017 | Deleted users remain in the database | `users.deleted` and delete route | Established |
| DEC-018 | Audit entries cannot be changed or deleted | SQLAlchemy event guards | Established |
| DEC-019 | Windows setup and updater scripts | Repository `.bat` and PowerShell files | Established |

## Pending owner decisions

| ID | Topic | Current behavior |
|---|---|---|
| DEC-P01 | Commission brackets | The 100,001–499,999 MWK gap returns zero |
| DEC-P02 | Reconciliation signs | Overage adds and shortage deducts |
| DEC-P03 | Production database | SQLite is implemented; PostgreSQL is unverified |
| DEC-P04 | Data retention | No approved policy |
| DEC-P05 | Production hosting | No confirmed topology |
| DEC-P06 | Digital reference uniqueness | Globally unique in the payment table |
| DEC-P07 | Master client uniqueness | No database uniqueness |
| DEC-P08 | Payment corrections | Not implemented |

Pending items must not be presented as approved requirements.
