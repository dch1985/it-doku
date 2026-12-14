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

---

## Problem: Automationsjobs bleiben dauerhaft auf `PENDING`

### Symptom

- `GET /api/automation/jobs` zeigt neue Jobs, aber der Status wechselt nicht zu `RUNNING`.

### Ursache

Jobs werden nur automatisch verarbeitet, wenn mindestens einer der folgenden Modi aktiv ist:

- `AUTOMATION_QUEUE_AUTORUN=true` (Queue-basiert)
- `AUTOMATION_RUN_IMMEDIATE=true` (direkt im API-Prozess)

Wenn beide Flags `false` sind, bleibt der Job bewusst auf `PENDING`.

### Lösung

1. Setze in `backend/.env` einen Verarbeitungsmodus:
   ```env
   AUTOMATION_RUN_IMMEDIATE=true
   # oder
   AUTOMATION_QUEUE_AUTORUN=true
   ```
2. Backend neu starten.
3. Optional: Job manuell ausführen:
   ```bash
   cd backend
   npm run automation:job -- <jobId>
   ```

### Verifikation

```bash
curl http://localhost:3002/api/automation/jobs
```

Erwartung: Status wechselt zu `RUNNING` oder `COMPLETED`.

---

## Problem: Connector lässt sich nicht aktivieren/deaktivieren

### Symptom

- `PATCH /api/automation/connectors/:id` liefert `403`.

### Typische Ursachen

1. **Globaler Connector** (`tenantId = null`) – darf nicht tenant-seitig geändert werden.
2. Connector gehört zu einem anderen Tenant.
3. Request enthält kein `isActive` als Boolean.

### Lösung

- Nur tenant-eigene Connectoren bearbeiten.
- `X-Tenant-ID` korrekt setzen.
- Payload validieren:
  ```json
  { "isActive": true }
  ```

---

## Problem: Knowledge Nodes sind nicht sichtbar oder liefern `403`

### Symptom

- `GET /api/knowledge` zeigt weniger Nodes als erwartet.
- `PATCH/DELETE /api/knowledge/:id` schlägt mit `403` fehl.

### Ursache

Knowledge Nodes sind tenant-sensitiv:

- Dokumentgebundene Nodes sind an die `document.tenantId` gebunden.
- Orphan Nodes (ohne `documentId`) nutzen Tenant-Information in `metadata`.

### Lösung

1. Sicherstellen, dass `X-Tenant-ID` korrekt gesendet wird.
2. Prüfen, ob der Node zum aktuellen Tenant gehört.
3. Bei neuen Orphan-Nodes `metadata` nicht entfernen, damit Tenant-Mapping erhalten bleibt.

---

## Problem: Compliance-Check oder Review-Workflow schlägt fehl

### Symptom

- `POST /api/compliance/quality/check` gibt `400` zurück.
- Review-Request wird nicht erstellt oder aktualisiert.

### Typische Ursachen

1. `documentId` fehlt beim Quality Check.
2. `reviewerId` ist ungültig oder existiert nicht.
3. Review/Finding gehört zu anderem Tenant.
4. Ungültige Status-/Action-Werte:
   - Finding: `RESOLVE` oder `REOPEN`
   - Review: `PENDING`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`

### Lösung

- Payload strikt gemäß API senden.
- Reviewer-ID vorab gegen User-Liste prüfen.
- Tenant-Kontext (`X-Tenant-ID`) konsistent halten.

### Beispiel: Quality Check

```bash
curl -X POST http://localhost:3002/api/compliance/quality/check \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: <tenant-id>" \
  -d '{"documentId":"<document-id>"}'
```
