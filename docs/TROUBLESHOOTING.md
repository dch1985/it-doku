# Troubleshooting Guide

## Problem: "Failed to load documents"

### Ursache: Azure SQL Server Firewall blockiert Verbindung

**Fehlermeldung:**

```
Cannot open server 'itdokusql1969' requested by the login.
Client with IP address '87.169.155.196' is not allowed to access the server.
```

### Lösungen:

#### Option 1: Azure Portal - Firewall-Regel hinzufügen (Empfohlen)

1. Gehe zu [Azure Portal](https://portal.azure.com)
2. Navigiere zu deiner SQL Server Instanz (`itdokusql1969`)
3. Gehe zu **Settings** → **Networking** oder **Firewalls and virtual networks**
4. Klicke auf **Add client IPv4 address** oder **+ Add a firewall rule**
5. Füge deine aktuelle IP-Adresse hinzu: `87.169.155.196`
6. ODER aktiviere **Allow Azure services and resources to access this server** (wenn du von Azure aus zugreifst)
7. Speichere die Änderungen (kann bis zu 5 Minuten dauern)

**Alternative via Azure CLI:**

```bash
az sql server firewall-rule create \
  --resource-group <your-resource-group> \
  --server itdokusql1969 \
  --name MyIP \
  --start-ip-address 87.169.155.196 \
  --end-ip-address 87.169.155.196
```

#### Option 2: Temporäre lokale Datenbank für Entwicklung

Falls du für die Entwicklung eine lokale Datenbank verwenden möchtest:

1. Ändere `backend/prisma/schema.prisma`:

```prisma
datasource db {
  provider = "sqlite"  // Statt "sqlserver"
  url      = "file:./dev.db"
}
```

2. Führe Migrationen aus:

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

3. Erstelle einen Demo-User:

```bash
npx prisma studio
# Oder via SQL:
npx prisma db execute --stdin <<< "INSERT INTO users (id, email, name, role) VALUES ('demo-user-id', 'demo@local.dev', 'Demo User', 'ADMIN');"
```

#### Option 3: IP-Adresse dynamisch hinzufügen (PowerShell Script)

Erstelle ein Script, das deine aktuelle IP-Adresse automatisch hinzufügt:

```powershell
# Get current IP
$currentIP = (Invoke-WebRequest -Uri "https://api.ipify.org" -UseBasicParsing).Content

# Add to Azure SQL Firewall via Azure CLI
az sql server firewall-rule create \
  --resource-group <your-resource-group> \
  --server itdokusql1969 \
  --name "DevIP-$(Get-Date -Format 'yyyyMMdd')" \
  --start-ip-address $currentIP \
  --end-ip-address $currentIP
```

### Prüfung ob Problem behoben ist:

```bash
# Test Backend API
curl http://localhost:3001/api/health

# Test Documents Endpoint
curl http://localhost:3001/api/documents
```

### Temporäre Workaround (wenn Firewall nicht geändert werden kann)

Falls du die Firewall-Regel nicht sofort ändern kannst, implementiere eine Fallback-Lösung:

```typescript
// backend/src/routes/documents.ts
router.get("/", async (req: Request, res: Response) => {
  try {
    const documents = await prisma.document.findMany({
      orderBy: { updatedAt: "desc" },
    });
    res.json(documents);
  } catch (error: any) {
    // Fallback: Return empty array if database is unavailable
    if (error.code === "P1001" || error.message.includes("firewall")) {
      console.warn(
        "[Documents] Database firewall issue - returning empty array",
      );
      return res.json([]);
    }
    throw error;
  }
});
```

## Problemgruppe: Automation / Queue / Worker

### Problem: `Tenant identifier required. Please provide X-Tenant-ID or X-Tenant-Slug header.`

**Ursache:**

- `/api/automation/*` verwendet Tenant-Middleware.
- In Produktion ist ein Tenant-Header Pflicht.

**Lösung:**

```bash
curl -H "X-Tenant-ID: <tenant-id>" http://localhost:3001/api/automation/jobs
# oder
curl -H "X-Tenant-Slug: <tenant-slug>" http://localhost:3001/api/automation/jobs
```

Für lokale Entwicklung kann `NODE_ENV=development` oder `DEV_AUTH_ENABLED=true` den strikten Tenant-Zwang lockern (nur für Dev-Workflows geeignet).

### Problem: `Service Bus Provider ausgewählt, aber AZURE_SERVICE_BUS_CONNECTION_STRING oder AZURE_SERVICE_BUS_QUEUE_NAME fehlt.`

**Ursache:**

- `AUTOMATION_QUEUE_PROVIDER=servicebus` gesetzt, aber Pflichtvariablen fehlen.

**Lösung:**

1. Entweder Service-Bus-Konfiguration vollständig setzen:
   ```env
   AUTOMATION_QUEUE_PROVIDER=servicebus
   AZURE_SERVICE_BUS_CONNECTION_STRING=Endpoint=sb://...
   AZURE_SERVICE_BUS_QUEUE_NAME=generation-jobs
   ```
2. Oder auf lokale Queue umstellen:
   ```env
   AUTOMATION_QUEUE_PROVIDER=memory
   ```

### Problem: Jobs bleiben dauerhaft auf `PENDING`

**Ursache (typisch):**

- Weder `AUTOMATION_RUN_IMMEDIATE=true` noch `AUTOMATION_QUEUE_AUTORUN=true` gesetzt.
- Queue-Modus aktiv, aber kein konsumierender Prozess verarbeitet Nachrichten.

**Lösung:**

- Für lokale, synchrone Verarbeitung:
  ```env
  AUTOMATION_RUN_IMMEDIATE=true
  AUTOMATION_QUEUE_AUTORUN=false
  ```
- Für Queue-Verarbeitung:
  ```env
  AUTOMATION_QUEUE_AUTORUN=true
  AUTOMATION_QUEUE_PROVIDER=memory
  ```
  oder mit Service Bus:
  ```env
  AUTOMATION_QUEUE_AUTORUN=true
  AUTOMATION_QUEUE_PROVIDER=servicebus
  AZURE_SERVICE_BUS_CONNECTION_STRING=...
  AZURE_SERVICE_BUS_QUEUE_NAME=...
  ```

### Problem: Worker läuft, verarbeitet aber keine Jobs

**Ursache:**

- Bei `AUTOMATION_QUEUE_PROVIDER=memory` ist die Queue pro Prozess isoliert.
- API-Prozess und Worker-Prozess teilen sich dann keine Nachrichten.

**Lösung:**

- Für Multi-Prozess-Betrieb Service Bus verwenden (`servicebus` Provider).
- Alternativ Jobs im API-Prozess direkt laufen lassen (`AUTOMATION_RUN_IMMEDIATE=true`).

### Problem: Connector kann nicht deaktiviert werden (`Globale Connectoren können nicht angepasst werden`)

**Ursache:**

- Connector hat `tenantId = null` (global).
- Global Connectoren sind per Tenant-API absichtlich schreibgeschützt.

**Lösung:**

- Tenant-spezifischen Connector verwenden oder globalen Datensatz administrativ pflegen.

### Problem: `Job kann in seinem aktuellen Status nicht abgebrochen werden`

**Ursache:**

- `cancel` ist nur für `PENDING` und `RUNNING` erlaubt.

**Lösung:**

- Nur aktive Jobs abbrechen. Für fehlgeschlagene Jobs stattdessen `retry` verwenden.

### Problem: Unerwartet viele Quality Findings bei neuen Drafts

**Ursache:**

- Der aktuelle Draft-Generator erzeugt standardmäßig TODO-Blöcke.
- Quality-Checks markieren TODO/fehlenden Kontext/fehlenden Review-Hinweis.

**Lösung:**

- Draft redaktionell nachbearbeiten:
  - TODOs entfernen
  - Kontextabschnitt ergänzen (`## Kontext` oder `## Context`)
  - Review-/Freigabeprozess explizit dokumentieren

## Weitere häufige Probleme

### Backend läuft nicht

- Prüfe ob Port 3001 frei ist: `netstat -ano | findstr :3001`
- Starte Backend: `cd backend && npm run dev`

### Frontend kann Backend nicht erreichen

- Prüfe CORS-Einstellungen im Backend
- Prüfe ob `VITE_API_URL` in `frontend/.env` korrekt gesetzt ist
- Prüfe Browser-Konsole für CORS-Fehler

### Datenbank-Fehler

- Prüfe `DATABASE_URL` in `backend/.env`
- Führe Prisma Migrationen aus: `npx prisma migrate dev`
- Generiere Prisma Client: `npx prisma generate`
