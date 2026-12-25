# CFL HSE Management System

A dedicated Health, Safety and Environment (HSE) management application for Combined Fabrics Limited.

## Repository

- HSE-only repository: https://github.com/Khushimuhammad54/CFL-HSE-Management
- Source/reference repository: https://github.com/Khushimuhammad54/Hse-Management
- The source repository is retained unchanged. Do not copy its tracked `.env` file or commit credentials.

## HSE scope

- HSE dashboard and KPI reporting
- Employee directory/reference records required by HSE workflows
- HSE training and training history
- HSE inspections and non-conformity/corrective-action tracking
- Fire safety and emergency management
- Incident and near-miss reporting
- PPE records
- HSE inventory, item registration, stock receiving, balances and issuance
- HSE audits, compliance and CAP tracking
- HSE meetings and safety committee/WST records

HR-only attendance, leave, shift roster, overtime, advance salary and attendance/leave reports are out of scope. Employee master/reference data remains because HSE workflows depend on it.

## Roles and permissions

- **HSE_TEAM:** operational HSE entry, item registration, stock receiving and stock issuance, subject to backend authorization.
- **HOD:** department-level review and approval; may issue stock only within the authorized department.
- **GM:** monitoring/read-only role. The existing backend role `ADMIN` is displayed as GM.

The frontend menu is not a security boundary. Every permission must also be enforced by backend middleware and route handlers.

## Technology

- Frontend: React 19 + Vite
- Backend: Node.js + Express 5
- Database: PostgreSQL
- Backend default port: 5001
- Frontend default development port: 5173
- Database name used by the application: `cfl_hse_db`

## Local setup

### 1. Frontend

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Update `VITE_API_BASE_URL` in `.env.local` when the backend is hosted somewhere other than `http://localhost:5001/api`.

### 2. Backend

```bash
cd server
npm ci
cp .env.example .env
```

Update `server/.env` with your own PostgreSQL credentials and a long random `JWT_SECRET`, then start:

```bash
npm run dev
```

### 3. Database

Create the PostgreSQL database `cfl_hse_db`. For a fresh installation, review and apply the SQL files in this order:

1. `schema.sql`
2. `seed.sql`
3. `employees.sql`
4. `user_management.sql`
5. `item_master.sql`
6. `item_approval.sql`
7. `hse_workflow_compatibility.sql`
8. `training.sql`

The compatibility and training scripts are additive and safe to re-run. For an existing database, first take a verified backup, inspect the current schema, and apply only the reviewed additive migrations. Do not replay the fresh-install scripts blindly against a live database.

## Automated checks

GitHub Actions workflow `.github/workflows/ci.yml` runs:
- Frontend dependency installation and production build.
- ESLint checks across the JavaScript/JSX project files.
- Backend dependency installation and JavaScript syntax checks.

A successful frontend build does not verify database connectivity, authentication, authorization, or end-to-end workflows.

## Known implementation limitations

- Training now has a PostgreSQL table and authenticated CRUD API. HSE_TEAM can create/update/delete records; HOD and GM can view records (HOD results are department-scoped when department names match the department master).
- Inspections, incidents, non-conformities and PPE pages still use the shared local-records/localStorage approach; dedicated database APIs are pending. Existing browser localStorage training records are not automatically imported into PostgreSQL.
- Inventory, item registration and approval flows use backend APIs.
- Local development currently expects the backend at `http://localhost:5001/api`; configure a production API base URL before deployment.
- Verify the complete SQL setup, user roles, route permissions, file imports, and real database workflows before production use.

## Migration safety

- The original `Hse-Management` repository is not modified by this migration.
- No database tables or records are dropped as part of repository separation.
- Never commit `.env`, access tokens, database passwords, or production secrets.
- If credentials were previously committed to the old repository, rotate them independently.
