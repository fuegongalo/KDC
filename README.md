# Kairos Digital Collections (KDC)

Milestone 5: client matching and review. The app uses SQLite. You do not need Docker or PostgreSQL.

## What to install (about 1.5 GB)
1. Python 3.12 from python.org. Select "Add Python to PATH" in the installer.
2. Node.js 22 (LTS) from nodejs.org.
3. VS Code (optional, but recommended).

## Run on Windows (the easy way)
Double-click these files in this order:
1. `1-setup-backend.bat` (one time)
2. `3-setup-frontend.bat` (one time)
3. `2-start-backend.bat` (keep the window open)
4. `4-start-frontend.bat` (keep the window open)
5. Open http://localhost:5173 in Chrome. The Server and Database lines must show OK.

To stop the app, close the two windows.

## Run on Mac or Linux
Backend:
1. `cd backend`
2. `python3 -m venv .venv`
3. `source .venv/bin/activate`
4. `pip install -r requirements-dev.txt`
5. `cp .env.example .env`
6. `uvicorn app.main:app --reload`

Frontend (in a second terminal):
1. `cd frontend`
2. `npm install`
3. `npm run dev`

## Test the app on your phone
1. Connect the phone and the PC to the same Wi-Fi.
2. Start the frontend with `npm run dev:phone` in the `frontend` folder.
3. Find the PC address in the terminal (Network line). Open it in Chrome on the phone.

## Run the backend tests
Double-click `5-run-backend-tests.bat`, or run `pytest` in the `backend` folder with the virtual environment active.

## Database
- The database is the file `backend/kdc.db`. It is created when the app starts. Delete the file to start again.
- Make a migration after you change a model: `alembic revision --autogenerate -m "message"`
- Apply migrations: `alembic upgrade head`
- Run these two commands in the `backend` folder with the virtual environment active.
- Before go-live, test with PostgreSQL. Install `requirements-postgres.txt` and set `DATABASE_URL` in `backend/.env` to `postgresql+psycopg://user:password@host:5432/kdc`.

## Docker (optional, later)
The folder `optional-docker` has a Docker Compose file with PostgreSQL. Use it only when you have enough disk space.

## Structure
- `backend/app/config.py` settings from environment variables
- `backend/app/db.py` database engine, session, base class
- `backend/app/api/` API routes (one file for each area)
- `backend/app/models/` database models
- `frontend/src/styles/theme.css` dark mode design tokens
- `frontend/src/ui.tsx` shared modal dialogs and filterable tables; use `FilterableTable` for every new data table
- `frontend/src/api/client.ts` backend call helper
- `frontend/src/pages/` screens

## Rules for the code (from the specification)
- Never cache API data in the browser (client and payment data).
- Store all times in UTC. Show them in Africa/Blantyre.
- Use fictional data in development and tests.
- Keep the code working on SQLite and PostgreSQL. Do not use database-specific features.

## Accounts (Milestone 2)
- Run `6-create-admin.bat` to make an administrator. Make two administrators.
- Administrators add all other users on the screen.
- Staff need a password and a one-time code. Collectors need a PIN and an approved phone.

## Next
Milestone 5: client matching and review.
