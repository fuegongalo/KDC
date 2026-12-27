# Business Rules

## Status terms

- CONFIRMED: Direct support in implementation or tests
- DOCUMENTED: Present in project documentation but not independently verified
- PENDING APPROVAL: Implemented but unresolved as an approved business rule

## Confirmed implemented rules

| ID | Rule | Evidence |
|---|---|---|
| BR-001 | Store money as integer tambala | `backend/app/models/clients.py`, `backend/app/models/payment.py` |
| BR-002 | A payment cannot exceed remaining client balance | `confirm_payment()` |
| BR-003 | Receipt book plus receipt number is unique | `Payment` model |
| BR-004 | Digital transaction references are normalized and unique | `payments.py` |
| BR-005 | A collector must claim a client before collecting, except administrators | `collect.py`, `payments.py` |
| BR-006 | One claim exists per session client; first claim wins | `Assignment.session_client_id` |
| BR-007 | Another collector cannot see or claim a collector's claimed client | `collect.py` |
| BR-008 | A claim cannot be released after payment | `remove_claim()` |
| BR-009 | One active session exists per market and date | `CollectionSession.active_key` |
| BR-010 | Files cannot be added after session start | `upload_session_file()` |
| BR-011 | Arrears clients take precedence over schedule clients | `backend/app/importer.py` |
| BR-012 | Loan book is authoritative for balances and dates | `importer.build()` |
| BR-013 | Ambiguous matches require staff confirmation | `confirm_match()` |
| BR-014 | Saved matches reuse later sessions in the same market | `NameMatch` and `importer.build()` |
| BR-015 | Office cannot cancel paid sessions; managers and administrators can | `cancel_session()` |
| BR-016 | Confirmed payments cannot be edited or deleted | SQLAlchemy event guard |
| BR-017 | Audit entries cannot be edited or deleted | SQLAlchemy event guard |
| BR-018 | Staff logout after 20 idle minutes | Backend and frontend inactivity checks |
| BR-019 | Collector lock after 3 idle minutes | Backend and frontend inactivity checks |
| BR-020 | Temporary lock after 5 failures; administrative lock after 10 | `register_failure()` |

## Import rules

- Uploaded files must end in `.csv`.
- Default upload limit is 5 MB.
- Session files require exact CSV headers.
- The batch file date must match the session date.
- CSV market values must match the session market.
- Blank, subtotal, and total rows are excluded.
- Loan and batch rows link by loan ID and national ID.
- Schedule and arrears names use normalized keys.
- Uncertain matches show candidates and require confirmation.
- Missing stored files stop import.

## Payment and balance calculations

`remaining = client.balance - sum(previous payments for client)`

A payment is rejected if its amount is greater than remaining balance.

Scheduled `confirm_amount` is capped at the client balance and at the remaining payment need.

### Reconciliation formula

`cash at close = cash collections - cash disbursements - transfers sent + transfers received - expenses - commissions + overage - shortage`

PENDING APPROVAL:

- Overage is implemented as an addition.
- Shortage is implemented as a deduction.
- The project has no approved statement for this sign convention.

### Loan commission

`backend/app/api/payments.py` implements:

| Balance | Commission |
|---|---|
| < MWK 50,000 | MWK 1,000 |
| MWK 50,000 | MWK 1,000 |
| MWK 50,001–<MWK 100,000 | MWK 2,000 |
| MWK 100,000 | MWK 2,000 |
| MWK 500,000 | MWK 5,000 |
| > MWK 500,000 | MWK 5,000 |
| Gaps not in an explicit branch | MWK 0 |

PENDING APPROVAL: the MWK 100,001–499,999 range was not approved in project documentation and returns zero.

## Audit requirements

Audit important login, lockout, user, device, session, file, match, claim, payment, reconciliation, and export actions. Audit rows contain actor, action, target, IP, device, and timestamp where applicable.
