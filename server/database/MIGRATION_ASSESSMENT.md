# CFL HSE Database Migration Assessment

## Purpose

This document records the safe migration assessment for moving the existing CFL database into the HSE-only `CFL-HSE-Management` application. It is a migration plan, not a database restore script.

## Safety rules

- Keep the original database and uploaded SQL backup unchanged.
- Never commit SQL dumps, employee personal information, password hashes, login history, or production credentials to this public repository.
- Do not run a restore against a live database until the target schema has been reconciled and a separate staging restore has passed validation.
- Do not drop or truncate any existing table as part of this migration.
- The source backup contains HR-only data; it must not be imported into this HSE-only application.

## Source backup findings

The inspected plain-text PostgreSQL backup contains 29 table definitions. It includes HSE master and inventory data, employee reference records, user accounts, and HR-only tables. It does not contain a dedicated HSE training-history table.

### HSE scope to preserve

Subject to schema reconciliation and staging validation:

- `departments`
- `locations`
- `employees` (HSE employee directory/reference data only; protect personal fields)
- `hse_items`
- `item_registration_requests`
- `stock_balances`
- `stock_transactions`
- `stock_issues`
- `replacement_requests`
- `inventory_requests`
- `stock_receiving_requests`
- `stock_issuance_requests`
- `audit_logs`
- `user_roles`, `app_users`, and `department_hods` only after account/role review

User login and activity logs should not be migrated by default. Retain them only if there is a documented audit-retention requirement and an approved privacy/security review.

### HR-only tables to exclude

Do not import these tables into the HSE-only application:

- `attendance`
- `attendance_punches`
- `manual_attendance_requests`
- `leave_requests`
- `leave_approval_history`
- `overtime_batches`
- `overtime_batch_employees`
- `overtime_approval_history`
- `shift_schedules`

The source also contains `areas` and `department_areas`; these are not currently part of the target application's declared HSE schema. Do not import them until a specific HSE feature requires them.

## Schema reconciliation required before data import

The current target repository SQL and the inspected source backup are not fully aligned:

1. The target `schema.sql` defines `inventory_requests`, while the source also has a separate `stock_issuance_requests` workflow with approved and issued quantities. Confirm which workflow the current API uses before mapping records.
2. The source includes `stock_receiving_requests`; ensure the target schema creates this table before importing its rows.
3. The source `app_users` includes an `employee_id` column that is not present in the target `user_management.sql`. Reconcile this column and its foreign-key relationship before importing accounts.
4. The source `item_registration_requests` includes `department_id`; the target definition does not currently include it.
5. Verify foreign keys, unique constraints, sequences/identity values, and ID relationships before loading data. Reset sequences only after successful import and validation.

Do not rename `stock_issuance_requests` to `inventory_requests` or merge their records without an explicit field-by-field mapping. Their workflows and columns are not interchangeable.

## Missing HSE data modules

The source backup does not include dedicated tables for HSE training/training history, inspections, incidents, non-conformities, PPE records, or fire-safety inspections. The current frontend has local-record-backed pages for several of these modules. Their records are not part of this SQL backup and must not be represented as migrated.

A separate design and implementation is required to persist these modules through authenticated backend APIs. Training history must be collected from its actual source (if available); it cannot be reconstructed from this backup.

## Recommended execution sequence

1. Create a separate staging database from a copy of the source backup.
2. Apply the target HSE schema and all required additive migrations to a fresh staging target.
3. Reconcile the schema differences listed above.
4. Export/import only the approved HSE table allowlist; exclude HR-only tables and personal/security logs by default.
5. Validate row counts, foreign-key integrity, item balances against stock transactions, and account role assignments.
6. Run API and role-permission tests for HSE_TEAM, HOD, and GM (backend ADMIN).
7. Obtain approval before any production cutover. Keep the original database and backup as rollback sources.

## Current status

- Backup inspected; no database restore or production write performed.
- No database rows have been copied into this repository or another database.
- No HR-only modules or records have been added to the HSE-only application.
- This assessment does not certify the application as production-ready.
