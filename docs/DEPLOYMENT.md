# Deployment Guide

## Pre-Deployment Checklist

### Backend

- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Generate Prisma Client: `npx prisma generate`
- [ ] Set all required environment variables
- [ ] Configure Azure SQL Server firewall rules
- [ ] Test database connection
- [ ] Test authentication endpoints
- [ ] Decide automation execution mode (`AUTOMATION_RUN_IMMEDIATE` vs. `AUTOMATION_QUEUE_AUTORUN`)
- [ ] If using `servicebus`: verify `AZURE_SERVICE_BUS_CONNECTION_STRING` and `AZURE_SERVICE_BUS_QUEUE_NAME`
- [ ] Test one automation job end-to-end (`POST /api/automation/jobs` + status check)

### Frontend

- [ ] Set all required environment variables
- [ ] Configure Azure AD B2C redirect URIs
- [ ] Build frontend: `npm run build`
- [ ] Test build output

---

## Environment Variables

### Backend Production

```env
NODE_ENV=production
PORT=8080
DATABASE_URL=sqlserver://...
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_OPENAI_KEY=your-key
AZURE_OPENAI_ENDPOINT=your-endpoint
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_VERSION=2024-02-01
FRONTEND_URL=https://your-frontend-domain.com
AUTOMATION_QUEUE_AUTORUN=false
AUTOMATION_RUN_IMMEDIATE=false
AUTOMATION_QUEUE_PROVIDER=memory
AZURE_SERVICE_BUS_CONNECTION_STRING=
AZURE_SERVICE_BUS_QUEUE_NAME=
```

### Automation Variables (behavior verified in source code)

The automation pipeline behavior is controlled in:

- `backend/src/services/automation.service.ts`
- `backend/src/lib/automation.queue.ts`
- `backend/src/workers/automation.worker.ts`

| Variable                              | Default  | Effect                                                                       |
| ------------------------------------- | -------- | ---------------------------------------------------------------------------- |
| `AUTOMATION_RUN_IMMEDIATE`            | `false`  | Runs `processJob()` directly on job creation/retry inside the API process.   |
| `AUTOMATION_QUEUE_AUTORUN`            | `false`  | Publishes jobs to `automationQueue` and enables queue subscriber processing. |
| `AUTOMATION_QUEUE_PROVIDER`           | `memory` | Queue backend (`memory` or `servicebus`).                                    |
| `AZURE_SERVICE_BUS_CONNECTION_STRING` | empty    | Required when provider is `servicebus`.                                      |
| `AZURE_SERVICE_BUS_QUEUE_NAME`        | empty    | Required when provider is `servicebus`.                                      |

> Priority rule: if both `AUTOMATION_QUEUE_AUTORUN=true` and `AUTOMATION_RUN_IMMEDIATE=true` are set, queue mode is used first (the immediate path is skipped).

### Frontend Production

```env
VITE_API_URL=https://your-backend-api.com/api
VITE_AZURE_CLIENT_ID=your-client-id
VITE_AZURE_TENANT_ID=your-tenant-id
```

---

## Automation Runbook

### 1) Choose execution mode

| Mode                    | Recommended for                                  | Required env                                                                                          |
| ----------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Immediate (synchronous) | Local development, quick debugging               | `AUTOMATION_RUN_IMMEDIATE=true`, `AUTOMATION_QUEUE_AUTORUN=false`                                     |
| In-process queue        | Simple environments without external queue infra | `AUTOMATION_QUEUE_AUTORUN=true`, `AUTOMATION_QUEUE_PROVIDER=memory`                                   |
| Service Bus queue       | Multi-instance environments                      | `AUTOMATION_QUEUE_AUTORUN=true`, `AUTOMATION_QUEUE_PROVIDER=servicebus`, plus Service Bus credentials |

Important constraints:

- `memory` provider is process-local; it does not deliver messages across separate processes/instances.
- With `AUTOMATION_QUEUE_AUTORUN=true`, the API process subscribes to the queue automatically. Running `automation:worker` adds another consumer.

### 2) Worker commands

```bash
cd backend

# Process exactly one job ID
npm run automation:job -- <jobId>

# Start continuous queue listener
npm run automation:worker
```

### 3) Automation API workflow (tenant-scoped)

All `/api/automation/*` endpoints are behind auth and tenant middleware in `backend/src/routes/automation.ts`.

Production request requirements:

- Valid auth token
- `X-Tenant-ID` or `X-Tenant-Slug` header

Development shortcut:

- `NODE_ENV=development` or `DEV_AUTH_ENABLED=true` activates dev auth and can allow calls without explicit tenant selection.

Example flow:

```bash
# z. B. http://localhost:3002/api (siehe VITE_API_URL) oder deine produktive API-URL
BASE_URL="http://localhost:<backend-port>/api"
TENANT_ID="<tenant-id>"

# 1) Connector anlegen
curl -X POST "$BASE_URL/automation/connectors" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d '{
    "name": "Backend Repo",
    "type": "GIT",
    "config": { "repo": "owner/repo", "branch": "main" }
  }'

# 2) Job starten
curl -X POST "$BASE_URL/automation/jobs" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d '{
    "intent": "UPDATE",
    "title": "API docs refresh",
    "connectorId": "<connector-id>",
    "payload": { "paths": ["backend/src/routes/automation.ts"] }
  }'

# 3) Jobs prüfen
curl -H "X-Tenant-ID: $TENANT_ID" "$BASE_URL/automation/jobs"

# 4) Optional: Retry / Cancel / Approve
curl -X POST -H "X-Tenant-ID: $TENANT_ID" "$BASE_URL/automation/jobs/<job-id>/retry"
curl -X POST -H "X-Tenant-ID: $TENANT_ID" "$BASE_URL/automation/jobs/<job-id>/cancel"
curl -X POST -H "X-Tenant-ID: $TENANT_ID" "$BASE_URL/automation/jobs/<job-id>/approve"

# 5) Suggestions auflösen
curl -X PATCH "$BASE_URL/automation/suggestions/<suggestion-id>" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d '{ "status": "APPLIED", "resolution": "Übernommen in Release 2026.12" }'
```

### 4) Operational checks

- API metrics endpoint: `GET /api/analytics`
  - Contains `automation.jobs.started/completed/failed`
  - Contains connector health (`OK`, `DEGRADED`, `OFFLINE`)
  - Contains open findings and applied/dismissed suggestion counters
- Job details endpoint: `GET /api/automation/jobs/:id`
- Worker log markers:
  - `[AutomationWorker] Processing job`
  - `[AutomationWorker] Job processed successfully`
  - `[AutomationWorker] Job failed`
- Queue log markers:
  - `[AutomationQueue] publish`
  - `[AutomationQueue] Service Bus Verbindung aufgebaut`
  - `[AutomationQueue] Service Bus subscription aktiv`

---

## Azure Deployment

### Backend (Azure App Service)

1. Create Azure App Service
2. Configure environment variables
3. Set up deployment from GitHub
4. Configure Azure SQL Server firewall
5. Run migrations on deployment

### Frontend (Azure Static Web Apps)

1. Create Azure Static Web App
2. Configure environment variables
3. Set build command: `npm run build`
4. Set output directory: `dist`
5. Configure Azure AD B2C redirect URIs

---

## Migration Commands

```bash
# Production migration (no prompts)
cd backend
npx prisma migrate deploy

# Generate client
npx prisma generate
```

---

## Post-Deployment

1. Test authentication flow
2. Test tenant creation
3. Test document CRUD operations
4. Monitor error logs
5. Set up Application Insights (optional)
6. Validate automation end-to-end (connector -> job -> suggestion -> status transitions).
7. (Optional) Run targeted automation commands: `npm run automation:job -- <jobId>` or `npm run automation:worker`.
