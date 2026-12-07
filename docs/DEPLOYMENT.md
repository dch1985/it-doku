# Deployment Guide

## Pre-Deployment Checklist

### Backend

- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Generate Prisma Client: `npx prisma generate`
- [ ] Set all required environment variables
- [ ] Configure Azure SQL Server firewall rules
- [ ] Test database connection
- [ ] Test authentication endpoints
- [ ] Decide Automation mode (`AUTOMATION_RUN_IMMEDIATE` vs. queue/worker)
- [ ] If `AUTOMATION_QUEUE_PROVIDER=servicebus`: set Service Bus connection + queue name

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

### Frontend Production

```env
VITE_API_URL=https://your-backend-api.com/api
VITE_AZURE_CLIENT_ID=your-client-id
VITE_AZURE_TENANT_ID=your-tenant-id
```

---

## Automation Queue Operations

### Runtime Modes

- **Immediate mode (local/dev fast path):**
  - `AUTOMATION_RUN_IMMEDIATE=true`
  - Jobs are processed directly after `POST /api/automation/jobs`
- **Queued mode (recommended for shared/prod setups):**
  - `AUTOMATION_QUEUE_AUTORUN=true`
  - `AUTOMATION_QUEUE_PROVIDER=memory` (single-process) or `servicebus` (distributed)

> If both `AUTOMATION_RUN_IMMEDIATE=false` and `AUTOMATION_QUEUE_AUTORUN=false`, jobs stay `PENDING` until a worker handles them manually.

### Worker Commands

```bash
cd backend

# Process a single job manually
npm run automation:job -- <jobId>

# Start a long-running queue listener
npm run automation:worker
```

### Service Bus Requirements

When `AUTOMATION_QUEUE_PROVIDER=servicebus`, these variables are mandatory:

```env
AZURE_SERVICE_BUS_CONNECTION_STRING=Endpoint=sb://...
AZURE_SERVICE_BUS_QUEUE_NAME=it-doku-automation
```

Without both variables, publish/subscribe fails with a runtime error.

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
6. Validate automation/knowledge/compliance/search/analytics API paths.

### Suggested Smoke Tests

Use a valid auth token and tenant id from your environment:

```bash
export API_BASE="https://<backend-domain>/api"
export TOKEN="<bearer-token>"
export TENANT_ID="<tenant-id>"

common_headers=(
  -H "Authorization: Bearer $TOKEN"
  -H "X-Tenant-ID: $TENANT_ID"
  -H "Content-Type: application/json"
)

curl -s "$API_BASE/automation/jobs" "${common_headers[@]}"
curl -s "$API_BASE/knowledge" "${common_headers[@]}"
curl -s "$API_BASE/compliance/quality/findings" "${common_headers[@]}"
curl -s "$API_BASE/search?q=review&type=knowledge" "${common_headers[@]}"
curl -s "$API_BASE/analytics" "${common_headers[@]}"
```

Expected outcome: no 5xx responses and non-empty JSON envelope for each endpoint.
