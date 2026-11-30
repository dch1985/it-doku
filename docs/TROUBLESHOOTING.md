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

- Prüfe ob der konfigurierte Backend-Port frei ist (Default `3002` in `backend/env.sample`), z. B. mit `ss -ltnp | grep 3002`
- Starte Backend: `cd backend && npm run dev`

### Frontend kann Backend nicht erreichen

- Prüfe CORS-Einstellungen im Backend
- Prüfe ob `VITE_API_URL` in `frontend/.env` korrekt gesetzt ist
- Prüfe Browser-Konsole für CORS-Fehler

### Datenbank-Fehler

- Prüfe `DATABASE_URL` in `backend/.env`
- Führe Prisma Migrationen aus: `npx prisma migrate dev`
- Generiere Prisma Client: `npx prisma generate`

## Automate / Centralize / Comply: Häufige Produktionsprobleme

### Problem: `Tenant identifier required. Please provide X-Tenant-ID or X-Tenant-Slug header.`

**Ursache:** Tenant-gebundene APIs (`/api/automation`, `/api/compliance`, `/api/knowledge`, `/api/search`, `/api/analytics`, `/api/assistant`) laufen über `tenantMiddleware`.

**Lösung:**

1. Sende `X-Tenant-ID` oder `X-Tenant-Slug` in jedem Request.
2. Stelle sicher, dass ein gültiger Auth-Token gesetzt ist.
3. Im lokalen Dev-Modus nur als Fallback nutzbar: `NODE_ENV=development` oder `DEV_AUTH_ENABLED=true` plus authentifizierter User.

---

### Problem: Automation-Jobs bleiben auf `PENDING`

**Typische Ursache:** `AUTOMATION_QUEUE_AUTORUN=false` und `AUTOMATION_RUN_IMMEDIATE=false`, aber kein Worker verarbeitet Queue-Nachrichten.

**Lösungspfad:**

1. **Einfach lokal:** `AUTOMATION_RUN_IMMEDIATE=true` setzen.
2. **Queue-basiert (ein Prozess):** `AUTOMATION_QUEUE_AUTORUN=true`.
3. **Queue-basiert (separater Worker):**
   - `AUTOMATION_QUEUE_PROVIDER=servicebus`
   - `AZURE_SERVICE_BUS_CONNECTION_STRING` + `AZURE_SERVICE_BUS_QUEUE_NAME` setzen
   - Worker starten: `npm run automation:worker`

> Hinweis: `AUTOMATION_QUEUE_PROVIDER=memory` ist prozesslokal und verbindet API- und Worker-Prozess nicht miteinander.

---

### Problem: `Service Bus Provider ausgewählt, aber AZURE_SERVICE_BUS_CONNECTION_STRING oder AZURE_SERVICE_BUS_QUEUE_NAME fehlt.`

**Ursache:** Provider ist auf `servicebus` gesetzt, aber mindestens eine notwendige Variable fehlt.

**Lösung:**

- Beide Variablen in `backend/.env` setzen:
  - `AZURE_SERVICE_BUS_CONNECTION_STRING`
  - `AZURE_SERVICE_BUS_QUEUE_NAME`
- Danach Backend/Worker neu starten.

---

### Problem: Connector lässt sich nicht deaktivieren

**Mögliche Fehlermeldungen:**

- `Globale Connectoren können nicht angepasst werden`
- `Connector gehört einem anderen Tenant`

**Ursache:** Nur tenant-eigene Connectoren dürfen über `PATCH /api/automation/connectors/:id` geändert werden.

**Lösung:**

- Prüfe `tenantId` des Connectors.
- Globale Connectoren (`tenantId = null`) als read-only behandeln.
- Tenant-Kontext des Requests verifizieren.

---

### Problem: Review Request / Review-Status schlägt fehl

**Häufige Ursachen:**

- `Reviewer wurde nicht gefunden` (ungültige `reviewerId`)
- `Ungültiger Review-Status` (nur `PENDING`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`)
- Tenant-Mismatch zwischen Request und Dokument

**Lösung:**

1. Reviewer-ID gegen die User-Datenquelle (Datenbank/Identity Provider) validieren.
2. Statuswerte strikt aus obiger Liste verwenden.
3. Tenant-Kontext für Dokument und Request angleichen.

---

### Problem: Knowledge-Nodes erscheinen nicht in `/api/search` Ergebnissen

**Ursache:** Tenant-spezifische Search berücksichtigt bei Knowledge-Suche primär Nodes mit verknüpftem Dokument (`knowledgeNode.document.tenantId`).

**Lösung / Workaround:**

- Dokumentlose Nodes zusätzlich über `GET /api/knowledge` prüfen.
- Wenn notwendig, Node mit Dokument verknüpfen oder Metadaten/Strategie für tenantbezogene Auffindbarkeit ergänzen.
