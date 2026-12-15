# IMAF Services Tracker

IMAF Services Tracker is a Laravel and React application for tracking service and equipment readiness, coordinating requests and schedules, reporting issues, and exchanging status data with external integrations.

## Features

- **Dashboard and notifications** — Review monitoring summaries and receive alerts for status changes and request activity.
- **Service inventory** — Create, view, update, filter, and remove services; attach pictures; track status history.
- **Service requests** — Clients submit requests; administrators review and approve them, track dispatch and return, and record return condition.
- **Feedback and issue reports** — Administrators review and resolve service feedback or issues.
- **Calendar and scheduling** — Schedule dispatch or maintenance work and reflect maintenance availability in service status.
- **Reports** — View monitoring reports and export CSV and PDF files.
- **User administration** — Admins can create and manage accounts, assign roles, and suspend or reactivate access.
- **External integrations** — Admins can configure integrations. The versioned API supports listing services and updating a service status using an integration key.
- **Account security and preferences** — Login, password reset, two-factor authentication, profile picture and security settings, and appearance preferences. Email verification is not required.

## Access portals

- **Client portal** — Register at `/register` and sign in at `/login`.
- **Command portal** — Administrators sign in at `/admin_login`. Administrator registration is not public; accounts are created by an administrator.

### Client access

Clients can view the dashboard and calendar, browse services and equipment, and submit requests from the Services page. The Requests page shows only their own request statuses and is read-only; administrators approve, dispatch, and complete requests. Clients can also manage their own profile, security, and appearance settings. Service inventory changes, scheduling changes, reports, feedback and issue management, user administration, and integrations are administrator-only.

## Requirements

- PHP 8.3 or later
- Composer
- Node.js and npm

The example environment uses SQLite, so a separate database server is not required for local development.

## Local setup

From the project directory in PowerShell:

```powershell
if (-not (Test-Path database\database.sqlite)) {
    New-Item -ItemType File -Path database\database.sqlite
}
composer run setup
php artisan db:seed
```

`composer run setup` installs PHP and JavaScript dependencies, creates `.env` from `.env.example` if needed, generates the application key, runs migrations, and builds the frontend assets. The seeder adds sample accounts and monitoring data.

Start the application and Vite development server:

```powershell
composer run dev
```

Open the local URL printed by the development server (the example configuration uses `http://localhost:8000`).

## Admin login

On a freshly seeded local database, open `/admin_login` and use:

| Field    | Value                           |
| -------- | ------------------------------- |
| Email    | `admin@services-monitoring.mil` |
| Password | `password`                      |

This account is defined by the database seeder and is intended **only for local development and demos**. Change the password immediately after logging in. Never use these credentials in a deployed or production environment.

Admin-only screens include **Settings → Users** and **Settings → Integrations**. Non-admin users are denied access to those screens.

If the seeded account already exists in the database, running the seeder again does not replace its existing password. Use the application's password-reset process or update the account through an approved administrative process.

## Integration API

Configured integrations authenticate with the `X-Integration-Key` request header:

```text
GET  /api/v1/services
POST /api/v1/services/{service-code}/status
```

The services endpoint accepts optional `type`, `status`, and `location` query filters. A status update accepts a `status` and optional `notes` JSON field. Create and manage integration credentials in **Settings → Integrations**; keep integration keys private.

## Tests and checks

Run the application test suite:

```powershell
php artisan test
```

Other project checks:

```powershell
composer ci:check
npm run build
```

`composer ci:check` runs frontend checks, TypeScript checking, PHP formatting/static analysis, and tests. The automated test suite covers authentication, service management, requests and returns, scheduling, reports, account suspension, and integration API behavior.
