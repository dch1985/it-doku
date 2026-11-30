# Deployment Guide

## Pre-Deployment Checklist

### Backend

- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Generate Prisma Client: `npx prisma generate`
- [ ] Set all required environment variables
- [ ] Configure Azure SQL Server firewall rules
- [ ] Test database connection
- [ ] Test authentication endpoints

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
# Automationsmodus wählen (genau ein Muster aktiv nutzen)
# 1) Sync: AUTOMATION_RUN_IMMEDIATE=true
# 2) Queue im API-Prozess: AUTOMATION_QUEUE_AUTORUN=true
# 3) Externer Worker: beide false + Service Bus + Worker-Prozess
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

## Automation Processing Modes (Production)

| Mode                               | Flags                                                                 | Provider                                | Operational note                                                     |
| ---------------------------------- | --------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------- |
| **Sync (ein Prozess)**             | `AUTOMATION_RUN_IMMEDIATE=true`                                       | `memory` (default)                      | Job wird direkt bei `POST /api/automation/jobs` verarbeitet.         |
| **Queued (API konsumiert selbst)** | `AUTOMATION_QUEUE_AUTORUN=true`                                       | `memory` oder `servicebus`              | API publiziert und konsumiert Queue-Nachrichten im selben Prozess.   |
| **Queued (dedizierter Worker)**    | `AUTOMATION_QUEUE_AUTORUN=false` und `AUTOMATION_RUN_IMMEDIATE=false` | **`servicebus` empfohlen/erforderlich** | Worker (`npm run automation:worker`) konsumiert Nachrichten separat. |

> Wichtig: `AUTOMATION_QUEUE_PROVIDER=memory` ist prozesslokal. Für getrennte API/Worker-Prozesse ist `servicebus` notwendig, sonst bleiben Jobs auf `PENDING`.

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

### API Smoke Tests (nach Rollout)

Mit gültigem Token + Tenant Header sollten folgende Checks erfolgreich sein:

```bash
# Health
curl https://<backend-domain>/api/health

# Tenant-scoped reads (Authorization + X-Tenant-ID ergänzen)
curl -H "Authorization: Bearer <token>" -H "X-Tenant-ID: <tenantId>" \
  https://<backend-domain>/api/automation/jobs
curl -H "Authorization: Bearer <token>" -H "X-Tenant-ID: <tenantId>" \
  https://<backend-domain>/api/compliance/quality/findings
curl -H "Authorization: Bearer <token>" -H "X-Tenant-ID: <tenantId>" \
  https://<backend-domain>/api/knowledge
curl -H "Authorization: Bearer <token>" -H "X-Tenant-ID: <tenantId>" \
  "https://<backend-domain>/api/search?q=backup&type=knowledge"
curl -H "Authorization: Bearer <token>" -H "X-Tenant-ID: <tenantId>" \
  https://<backend-domain>/api/analytics
```

Für Worker-Betrieb zusätzlich Logprüfung:

- Start: `npm run automation:worker`
- Erwartet: `Listener active (provider: servicebus)` bzw. erfolgreiche Job-Logs.
