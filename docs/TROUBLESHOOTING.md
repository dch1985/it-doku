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

### Automationsjobs bleiben auf `PENDING`

**Symptom**

- Neue Jobs erscheinen in `/api/automation/jobs`, wechseln aber nie zu `RUNNING` oder `COMPLETED`.

**Ursache**

- `AUTOMATION_RUN_IMMEDIATE=false` **und** `AUTOMATION_QUEUE_AUTORUN=false`.
- Es läuft kein Worker (`npm run automation:worker`).

**Lösung**

1. Für lokale Entwicklung:
   ```env
   AUTOMATION_RUN_IMMEDIATE=true
   ```
2. Für Queue-Betrieb:
   ```env
   AUTOMATION_QUEUE_AUTORUN=true
   AUTOMATION_QUEUE_PROVIDER=memory
   ```
   oder Worker manuell starten:
   ```bash
   cd backend
   npm run automation:worker
   ```

### Fehler bei Azure Service Bus Queue Provider

**Symptom**

- Runtime-Fehler wie:  
  `Service Bus Provider ausgewählt, aber AZURE_SERVICE_BUS_CONNECTION_STRING oder AZURE_SERVICE_BUS_QUEUE_NAME fehlt.`

**Ursache**

- `AUTOMATION_QUEUE_PROVIDER=servicebus`, aber Pflichtvariablen sind nicht gesetzt.

**Lösung**

```env
AUTOMATION_QUEUE_PROVIDER=servicebus
AZURE_SERVICE_BUS_CONNECTION_STRING=Endpoint=sb://...
AZURE_SERVICE_BUS_QUEUE_NAME=it-doku-automation
```

Wenn Service Bus nicht genutzt wird:

```env
AUTOMATION_QUEUE_PROVIDER=memory
```

### Connector kann nicht aktiviert/deaktiviert werden

**Symptom**

- UI-Schalter ist deaktiviert oder API antwortet mit 403 bei `PATCH /api/automation/connectors/:id`.

**Ursache**

- Globaler Connector (`tenantId=null`) kann nicht tenant-seitig geändert werden.

**Lösung**

- Tenant-spezifischen Connector anlegen und diesen verwalten.
- Globale Connectoren nur über System-Administration ändern.

### Global Search findet keine Knowledge Nodes

**Symptom**

- `/api/search?q=...&type=knowledge` liefert keine Treffer trotz vorhandener Nodes.

**Häufige Ursachen**

1. Kein `X-Tenant-ID` Header gesetzt (tenant-scoped Daten werden gefiltert).
2. Dokumentlose Nodes sind einem anderen Tenant in `metadata.tenantId` zugeordnet.
3. Suchbegriff passt weder zu `content`, `type`, `tags` noch `metadata`.

**Lösung**

- Tenant Header prüfen.
- Node-Zuordnung prüfen (Dokument oder tenant-passende Metadata).
- Suchbegriff auf vorhandene Begriffe aus `content/type/tags` abstimmen.

### Compliance Review Request kann nicht erstellt werden

**Symptom**

- `POST /api/compliance/reviews` liefert Fehler (z. B. "Reviewer wurde nicht gefunden" oder 403).

**Ursache**

- Ungültige `reviewerId`, nicht vorhandenes Dokument oder Tenant-Mismatch.

**Lösung**

1. Sicherstellen, dass `documentId` existiert.
2. Reviewer aus `/api/users` auswählen (keine freie ID verwenden).
3. Tenant Header setzen, der zum Dokument passt.
