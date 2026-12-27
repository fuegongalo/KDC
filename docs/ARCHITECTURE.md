# Architecture

## System overview

KDC has a React/Vite frontend and a FastAPI backend. The frontend proxies `/api` requests to the backend in development. SQLAlchemy is the database boundary.

No queue, worker, cache server, or third-party API integration is implemented.

## Technology stack

| Area | Technology | Evidence |
|---|---|---|
| Frontend | React 18.3, TypeScript 5.5 | `frontend/package.json`, `frontend/tsconfig.json` |
| Build/PWA | Vite 5.4, vite-plugin-pwa, Workbox | `frontend/vite.config.ts` |
| Routing | React Router 6.26 | `frontend/src/App.tsx` |
| Backend | Python, FastAPI | `backend/requirements.txt`, `backend/app/main.py` |
| Validation | Pydantic and Pydantic settings | API models and `backend/app/config.py` |
| Database | SQLAlchemy 2.0, SQLite or PostgreSQL | `backend/app/db.py`, `backend/requirements-postgres.txt` |
| Migration | Alembic | `backend/migrations/` |
| Tests | pytest, FastAPI TestClient, HTTPX | `backend/tests/`, `backend/requirements-dev.txt` |
| Report | Hand-written PDF generation | `backend/app/pdf.py` |

## Project structure

- `frontend/src/App.tsx`: session state and role routing
- `frontend/src/api/client.ts`: shared fetch wrapper
- `frontend/src/pages/`: role and workflow screens
- `frontend/src/ui.tsx`: dialogs and shared table
- `frontend/src/styles/theme.css`: design tokens
- `backend/app/main.py`: FastAPI entry point
- `backend/app/api/`: route modules
- `backend/app/models/`: SQLAlchemy entities
- `backend/app/deps.py`: session, role, and audit dependencies
- `backend/app/importer.py`: CSV matching and import
- `backend/app/file_checks.py`: CSV validation
- `backend/app/security.py`: secrets, TOTP, tokens, and timezone
- `backend/tests/`: pytest suite
- `backend/migrations/`: migration history

## Frontend architecture

React state is local to components. `App.tsx` owns current user, lock state, idle timers, and top-level routes. `DialogProvider` owns shared alerts and confirmations.

`api<T>()` in `frontend/src/api/client.ts`:

- Prepends `/api`
- Sends credentials
- Sets `cache: "no-store"`
- Sends `X-KDC: 1`
- Converts JSON API errors to `ApiError`

The PWA runtime cache is intentionally empty. API paths are excluded from navigation fallback.

## Backend architecture

FastAPI routers are grouped as:

- `auth`: login, activity, lock, unlock, logout
- `admin`: users, devices, audit, PDF
- `sessions`: sessions, files, matches, master clients
- `collect`: collector sessions, claims, not-paid
- `payments`: payments and reconciliation
- `health`: application and database status

`create_app()` adds CORS, no-store headers, and protected-route dependencies.

## Data flow

1. React calls `api()` or an explicit fetch.
2. Vite proxies `/api` to port 8000 or `VITE_API_PROXY`.
3. FastAPI validates Pydantic input and resolves dependencies.
4. SQLAlchemy performs database reads or writes.
5. FastAPI returns JSON or a file response.
6. React updates local state.

## Authentication

- Collectors use a PIN and approved phone.
- Staff use a password and TOTP.
- Session tokens are stored as SHA-256 hashes.
- Staff idle timeout is 20 minutes.
- Collector inactivity locks after 3 minutes.
- Staff sessions expire after 12 hours.
- Collector sessions expire at local end of day.
- Server routes use `require_role(...)`.

## Configuration

`backend/app/config.py` reads `APP_ENV`, `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, timezone, lockout, storage, and upload settings.

Vite reads `VITE_API_PROXY`.

## Build and deployment

- Backend setup: `1-setup-backend.bat`
- Frontend setup: `3-setup-frontend.bat`
- Backend: `2-start-backend.bat`
- Frontend: `4-start-frontend.bat`
- Tests: `5-run-backend-tests.bat`
- Frontend build: `cd frontend && npm run build`
- Migration: `cd backend && .venv\Scripts\python.exe -m alembic upgrade head`

The PowerShell updater makes a backup and preserves `.env`, database files, and uploaded storage.
