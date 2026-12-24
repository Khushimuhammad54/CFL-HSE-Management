# CFL HSE Management System

A dedicated Health, Safety and Environment (HSE) management application for Combined Fabrics Limited.

## Project scope

This repository is the HSE-only successor workspace. The existing `Hse-Management` repository is retained unchanged as the source/reference project.

### HSE modules to retain or migrate
- HSE dashboard and KPI reporting
- Employee directory/reference records needed by HSE workflows
- HSE training, training attendance and employee training history
- HSE inspections and non-conformity / corrective-action tracking
- Fire safety and emergency management
- Incident and near-miss reporting
- PPE profiles, issuance and returns
- HSE inventory, item registration, stock receiving, balances and issuance
- HSE audits, compliance and CAP tracking
- HSE meetings and safety committee / WST records

### Excluded from this repository
HR-only attendance, leave, shift roster, overtime, advance salary and attendance/leave reports.

Employee reference data and HSE training history are not considered HR-only and must be preserved where they support HSE records.

## Access workflow
- HSE_TEAM: HSE operational entry and stock receiving/issuance as authorized.
- HOD: department-level review and approval.
- GM: monitoring role (existing backend ADMIN role is presented as GM).

The detailed permissions must be enforced by the backend, not only hidden in the interface.

## Technology
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: PostgreSQL

## Environment setup
Copy `server/.env.example` to `server/.env` and provide local credentials. Never commit `.env` or production secrets.

## Migration safety
- The source repository is not modified by this migration.
- No database tables or records are dropped as part of repository separation.
- Review dependencies and run frontend/backend tests before deploying this project.

## Migration status
Repository initialized. Source-code migration and HSE-only route cleanup are in progress; this README does not claim that the application is deployable yet.
