# Project Task Register

## Priorities

- P0: Blocks safe operation or business correctness
- P1: Required for a reliable release
- P2: Important engineering improvement
- P3: Optional improvement

## Open tasks

| ID | Task | Priority | Status | Acceptance criteria |
|---|---|---|---|---|
| TASK-001 | Approve commission brackets | P0 | Blocked | All balance ranges have approved values; code and tests use them |
| TASK-002 | Approve reconciliation signs | P0 | Blocked | Formula and sign behavior are documented and tested |
| TASK-003 | Define data retention | P0 | Blocked | Approved retention and deletion rules are documented |
| TASK-004 | Verify PostgreSQL workflows | P1 | Ready | Migrations and critical routes pass on PostgreSQL |
| TASK-005 | Add frontend automated tests | P1 | Ready | Login, routes, session, payment, and reconciliation have repeatable tests |
| TASK-006 | Add E2E smoke tests | P1 | Ready | Login, import, start, claim, payment, and audit export are automated or documented |
| TASK-007 | Add database financial/check constraints | P1 | Proposed | Approved checks protect roles, statuses, and financial validity |
| TASK-008 | Verify migration compatibility | P1 | Proposed | A copy of target data upgrades on SQLite and PostgreSQL |
| TASK-009 | Add audit table indexes | P2 | Ready | Audit date/user/action queries have migration-backed indexes |
| TASK-010 | Document backup and restore | P1 | Ready | Database, `.env`, storage, and migrations recover from a tested backup |
| TASK-011 | Document production security and hosting | P1 | Ready | CORS, secret, TLS, proxy, backup, and restore requirements are recorded |
| TASK-012 | Add database failure tests | P2 | Ready | Critical routes return safe errors for unavailable or conflicting database writes |
| TASK-013 | Split the collector screen | P2 | Proposed | Selection, payment, and reconciliation state have clearer boundaries |
| TASK-014 | Add CSV corruption and boundary tests | P2 | Ready | Encoding, headers, null bytes, duplicate rows, and large files are tested |
| TASK-015 | Verify PWA on Android | P1 | Ready | Collector login, lock, payment, and no-cache behavior are manually verified |
| TASK-016 | Review npm vulnerabilities | P1 | Ready | Dependency report is reviewed without forced upgrades |
| TASK-017 | Add frontend lint command | P2 | Proposed | A project lint command passes and matches TypeScript/React conventions |

## Items requiring owner review

- Payment corrections and reversals
- PostgreSQL as the production database
- Global digital-reference uniqueness
- Master client uniqueness
- Office cancellation of paid sessions
