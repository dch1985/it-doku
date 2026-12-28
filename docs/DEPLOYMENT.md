# Deployment Guide

This guide focuses on the currently active backend workflows: tenant-aware APIs, automation jobs, compliance checks, and knowledge nodes.

## Pre-Deployment Checklist

### Backend

- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Generate Prisma client: `npx prisma generate`
- [ ] Configure all backend env vars (see matrix below)
- [ ] Verify DB connectivity from runtime environment
- [ ] Confirm auth + tenant headers work (`/api/auth/*`, `/api/tenants`)
- [ ] Decide automation execution mode (immediate vs queue)
- [ ] If queue mode is used, ensure worker/subscriber process is running

### Frontend

- [ ] Set `VITE_API_URL` to the backend API URL
- [ ] Configure Azure AD B2C client/tenant values
- [ ] Build frontend: `npm run build`
- [ ] Smoke test pages that call `/api/automation`, `/api/compliance`, `/api/knowledge`

---

## Backend Environment Variables

```env
NODE_ENV=production
PORT=8080
DATABASE_URL=sqlserver://...
FRONTEND_URL=https://your-frontend-domain.com

# Azure AD / Auth
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id

# Azure OpenAI (required for real draft generation)
AZURE_OPENAI_KEY=your-key
AZURE_OPENAI_ENDPOINT=your-endpoint
AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
AZURE_OPENAI_API_VERSION=2024-02-01

# Automation execution flags
AUTOMATION_QUEUE_AUTORUN=false
AUTOMATION_RUN_IMMEDIATE=false
AUTOMATION_QUEUE_PROVIDER=memory

# Required only when AUTOMATION_QUEUE_PROVIDER=servicebus
AZURE_SERVICE_BUS_CONNECTION_STRING=
AZURE_SERVICE_BUS_QUEUE_NAME=
```

### Frontend Environment Variables

```env
VITE_API_URL=https://your-backend-api.com/api
VITE_AZURE_CLIENT_ID=your-client-id
VITE_AZURE_TENANT_ID=your-tenant-id
```

---

## Automation Execution Modes

Choose exactly one mode per environment:

| Mode             | Env combination                                                                                    | Behavior                                                            | Operational note                      |
| ---------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| Immediate        | `AUTOMATION_RUN_IMMEDIATE=true`, `AUTOMATION_QUEUE_AUTORUN=false`                                  | `POST /api/automation/jobs` processes the job inline                | Simple, but request latency increases |
| In-process queue | `AUTOMATION_QUEUE_AUTORUN=true`, `AUTOMATION_QUEUE_PROVIDER=memory`                                | Jobs are published and consumed in the same runtime                 | Works for single instance deployments |
| External queue   | `AUTOMATION_QUEUE_AUTORUN=true`, `AUTOMATION_QUEUE_PROVIDER=servicebus`, `AZURE_SERVICE_BUS_*` set | Jobs are published to Azure Service Bus and consumed by subscribers | Preferred for scale-out deployments   |

> If queue mode is enabled and no consumer is active, jobs remain in `PENDING`.

---

## Azure Deployment

### Backend (Azure App Service)

1. Provision App Service and configure env vars.
2. Configure SQL firewall/network access.
3. Deploy backend code.
4. Run migrations:
   ```bash
   cd backend
   npx prisma migrate deploy
   npx prisma generate
   ```
5. Verify `/api/health` and `/api/docs`.
6. Verify at least one tenant-aware endpoint with `X-Tenant-ID`.

### Frontend (Azure Static Web Apps)

1. Deploy frontend code (`frontend/`).
2. Set `VITE_API_URL` to backend API base (`.../api`).
3. Build command: `npm run build`
4. Output directory: `dist`
5. Verify login flow and API calls for Automate/Centralize/Comply pages.

---

## Worker Operations

Use these commands when investigating queue behavior or running one-off jobs:

```bash
cd backend

# One-off processing (single job)
npm run automation:job -- <jobId>

# Long-running worker/subscriber
npm run automation:worker
```

---

## Post-Deployment Verification

Run a quick end-to-end smoke test:

1. Create or select a tenant.
2. `POST /api/automation/jobs` with tenant header.
3. Check `GET /api/automation/jobs` status transitions (`PENDING` -> `RUNNING` -> `COMPLETED`/`FAILED`).
4. Run `POST /api/compliance/quality/check` for a document.
5. Verify `/api/knowledge` create/list/update/delete flow.
6. Verify `/api/search?q=<term>` returns document/knowledge hits.
