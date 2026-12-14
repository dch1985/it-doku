# Deployment Guide

## Pre-Deployment Checklist

### Backend

- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Generate Prisma Client: `npx prisma generate`
- [ ] Set all required environment variables
- [ ] Configure Azure SQL Server firewall rules
- [ ] Test database connection
- [ ] Test authentication endpoints
- [ ] Verify automation execution mode (`AUTOMATION_QUEUE_AUTORUN` or `AUTOMATION_RUN_IMMEDIATE`)
- [ ] If `AUTOMATION_QUEUE_PROVIDER=servicebus`: set valid Service Bus connection + queue name
- [ ] Smoke-test tenant-aware APIs with `X-Tenant-ID` (`/api/automation`, `/api/compliance`, `/api/knowledge`)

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
6. (Optional) Automationsjobs testen: `npm run automation:job -- <jobId>` oder Worker starten (`npm run automation:worker`).

---

## Operational Smoke Tests (Automate / Comply / Centralize)

Run these checks after each backend deployment to validate the recently expanded workflows.

### 1) API health and auth baseline

```bash
curl https://<backend-domain>/api/health
```

Then verify authenticated requests include tenant context (`X-Tenant-ID`) for tenant-scoped endpoints.

### 2) Automation flow checks

1. `GET /api/automation/connectors` returns tenant/global connectors.
2. `POST /api/automation/jobs` creates a job.
3. Confirm status transitions in `GET /api/automation/jobs`.
4. If jobs stay `PENDING`, verify:
   - `AUTOMATION_QUEUE_AUTORUN=true`, or
   - `AUTOMATION_RUN_IMMEDIATE=true`, or
   - worker/manual job execution is active.

### 3) Compliance flow checks

1. Run `POST /api/compliance/quality/check` with a valid `documentId`.
2. Validate findings in `GET /api/compliance/quality/findings`.
3. Validate review loop with `POST/GET/PATCH /api/compliance/reviews`.

### 4) Knowledge flow checks

1. Create node via `POST /api/knowledge`.
2. Confirm tenant-scoped visibility via `GET /api/knowledge`.
3. Update/delete via `PATCH/DELETE /api/knowledge/:id` within the same tenant context.
