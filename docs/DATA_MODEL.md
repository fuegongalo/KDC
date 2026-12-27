# Data Model

## Overview

The live SQLite database has Alembic revision `5f8a1c2d4e60`. PostgreSQL compatibility is intended but not verified in a live deployment.

## Entity register

| Entity | Purpose | Primary key | Relationships |
|---|---|---|---|
| `users` | Accounts and collector profiles | `id` | Devices, sessions, assignments, payments |
| `devices` | Collector phone registration | `id` | `users` |
| `login_sessions` | Cookie-backed login state | `id` | `users`, optional `devices` |
| `audit_log` | Immutable application history | `id` | No foreign keys |
| `collection_sessions` | Collection day for a market | `id` | Files, clients, payments, reconciliation |
| `import_files` | CSV upload metadata and storage name | `id` | Session and uploader |
| `master_clients` | Master client directory | `id` | No direct foreign key |
| `session_clients` | Imported client for a session | `id` | Collection session |
| `name_matches` | Reusable confirmed name links | `id` | No direct foreign key |
| `assignments` | Collector claim | `id` | Session client and collector |
| `not_paid` | Not-paid outcome | `id` | Session client and collector |
| `payments` | Confirmed payment | `id` | Session, client, collector |
| `reconciliations` | Collector reconciliation | `id` | Session and collector |

## Main fields

### `users`

`id`; unique `username`; `full_name`; `role`; `secret_hash`; nullable `totp_secret`; `totp_last_step`; `phone`; `markets`; `active`; `failed_attempts`; nullable `locked_until`; `admin_locked`; `deleted`; UTC `created_at` and `updated_at`.

### `devices`

`id`; `user_id`; `token_hash`; `label`; `status`; UTC timestamps.

### `login_sessions`

`id`; unique `token_hash`; `user_id`; nullable `device_id`; `last_seen`; `expires_at`; `locked`.

### `audit_log`

`id`; `at`; `actor`; `action`; `target`; `ip`; `device`. SQLAlchemy blocks updates and deletes.

### `collection_sessions`

`id`; `market`; `collection_date`; `status`; unique nullable `active_key`; `created_by`; `started_at`; `cancelled_by`; `cancel_reason`; UTC timestamps.

### `import_files`

`id`; nullable `session_id`; `kind`; `market`; `original_name`; `stored_name`; `sha256`; `client_rows`; `replaced`; `uploaded_by_id`; UTC timestamps.

### `master_clients`

`id`; `market`; indexed `nid`; `name`; `gender`; `group_code`; indexed `name_key`.

### `session_clients`

`id`; `session_id`; `section`; `loan_id`; `nid`; `name`; `group_code`; `mobile`; `balance`; `arrears`; `expected`; `confirm_amount`; `review_note`; `loan_end`; nullable `days_in_arrears`.

Money fields are integer tambala.

### `name_matches`

`id`; `market`; `kind`; `group_code`; `name_key`; `file_name`; `target`; `target_label`; `confirmed_by`; UTC timestamps.

Unique key: market, kind, group, normalized name.

### `assignments`

`id`; unique `session_client_id`; indexed `collector_id`; UTC timestamps.

### `not_paid`

`id`; unique `session_client_id`; `collector_id`; UTC timestamps.

### `payments`

`id`; `session_id`; `session_client_id`; `collector_id`; integer `expected` and `amount`; `method`; nullable `reference`; `sender`; `receipt_book`; `receipt_number`; `receipt_date`; `receipt_status`; `payment_date`; UTC `confirmed_at`.

Unique: receipt book plus receipt number, and digital reference.

### `reconciliations`

`id`; `session_id`; `collector_id`; `supervisor_name`; JSON transfer lists; integer disbursements, expenses, overage, and shortage; UTC timestamps.

Unique: session plus collector.

## Constraints and indexes

- Unique username
- Unique login-session token
- Unique session active key
- Unique assignment per session client
- Unique not-paid per session client
- Unique payment receipt pair
- Unique payment reference
- Unique reconciliation per session/collector
- Unique saved name match per market/kind/group/name
- Foreign keys for entities that belong to users or sessions

Additional indexes exist for user names, device tokens, session files, master markets, session clients, assignments, and payments.

## Data integrity risks

- No database check constraints for roles or statuses
- No database constraints prevent negative money
- No unique constraint for master clients or loan IDs
- Payment and audit immutability depend on SQLAlchemy event handlers
- Audit and master-client NID fields lack some useful indexes
- Deleting users deletes assignments but leaves audit and payment records

## Sensitive data

Never expose real customer data or secrets in logs or tests. Sensitive fields include secret and TOTP fields, token hashes, NIDs, names, mobile numbers, balances, and audit IP/device data.

The API masks NID and mobile values for collectors.

## Migration history

Migrations cover users and access, sessions and files, imported clients, saved matches, assignments, soft user delete, payments, not-paid and loan dates, and reconciliation.

The live database Alembic revision is `5f8a1c2d4e60`.
