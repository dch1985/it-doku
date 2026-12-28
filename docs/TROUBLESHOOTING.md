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
curl http://localhost:3002/api/health

# Test Documents Endpoint
curl http://localhost:3002/api/documents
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

- Prüfe ob der konfigurierte Port frei ist (z. B. `3002` in `backend/.env`):
  - Linux/macOS: `lsof -i :3002`
  - Windows: `netstat -ano | findstr :3002`
- Starte Backend: `cd backend && npm run dev`

### Frontend kann Backend nicht erreichen

- Prüfe CORS-Einstellungen im Backend
- Prüfe ob `VITE_API_URL` in `frontend/.env` korrekt gesetzt ist
- Prüfe Browser-Konsole für CORS-Fehler

### Datenbank-Fehler

- Prüfe `DATABASE_URL` in `backend/.env`
- Führe Prisma Migrationen aus: `npx prisma migrate dev`
- Generiere Prisma Client: `npx prisma generate`

### "Tenant identifier required. Please provide X-Tenant-ID or X-Tenant-Slug header."

- Ursache: Tenant-Middleware hat keinen Tenant-Kontext erhalten.
- Lösung:
  - API Requests mit Header senden:
    ```bash
    curl http://localhost:3002/api/automation/jobs \
      -H "X-Tenant-ID: <tenant-id>"
    ```
  - Alternativ `X-Tenant-Slug` verwenden.
  - In lokaler Entwicklung kann `DEV_AUTH_ENABLED=true` den Tenant-Zwang lockern.

### Automationsjobs bleiben in `PENDING`

- Typische Ursachen:
  1. Queue-Modus aktiv, aber kein Consumer/Worker läuft.
  2. `AUTOMATION_QUEUE_AUTORUN=false` und `AUTOMATION_RUN_IMMEDIATE=false`.
- Lösung:
  - Für lokale Ausführung:
    ```bash
    AUTOMATION_RUN_IMMEDIATE=true
    AUTOMATION_QUEUE_AUTORUN=false
    ```
  - Oder Worker starten:
    ```bash
    cd backend
    npm run automation:worker
    ```
  - Job-Status prüfen:
    ```bash
    curl http://localhost:3002/api/automation/jobs -H "X-Tenant-ID: <tenant-id>"
    ```

### "Service Bus Provider ausgewählt, aber AZURE_SERVICE_BUS_CONNECTION_STRING oder AZURE_SERVICE_BUS_QUEUE_NAME fehlt."

- Ursache: `AUTOMATION_QUEUE_PROVIDER=servicebus`, aber Service-Bus-Konfiguration ist unvollständig.
- Lösung:
  - Setze beide Variablen:
    - `AZURE_SERVICE_BUS_CONNECTION_STRING`
    - `AZURE_SERVICE_BUS_QUEUE_NAME`
  - Oder für lokale Entwicklung auf `AUTOMATION_QUEUE_PROVIDER=memory` wechseln.

### "Zugriff verweigert" bei Knowledge Nodes

- Ursache: Node oder zugeordnetes Dokument gehört zu einem anderen Tenant.
- Lösung:
  - Korrekte Tenant-ID im Header setzen.
  - Prüfen, ob `documentId` auf ein Dokument des gleichen Tenants zeigt.
  - Bei tenant-losen Nodes (`documentId=null`) darauf achten, dass die Metadata-Tenant-ID stimmt.

### "Ungültiger Review-Status: ..."

- Ursache: Beim Update eines Review Requests wurde ein nicht unterstützter Status gesendet.
- Gültige Werte:
  - `PENDING`
  - `APPROVED`
  - `REJECTED`
  - `CHANGES_REQUESTED`
