# AI Transformation Roadmap

## Automatisierung & Queue-Integration

- **Ist-Stand (implementiert):**
  - Jobs können synchron (`AUTOMATION_RUN_IMMEDIATE=true`) oder queue-basiert (`AUTOMATION_QUEUE_AUTORUN=true`) verarbeitet werden.
  - Queue-Provider unterstützt `memory` und `servicebus` inkl. `AZURE_SERVICE_BUS_CONNECTION_STRING` + `AZURE_SERVICE_BUS_QUEUE_NAME`.
  - Worker ist vorhanden: `npm run automation:worker` (dauerhaft) und `npm run automation:job -- <jobId>` (einzelner Job).
  - API-Flows sind tenant-scoped (`/api/automation/*`) und liefern Jobs, Vorschläge und Findings für UI/Analytics.
- **Nächste Ausbaustufe:**
  - Status-Events für UI in Echtzeit (z. B. WebSocket/SignalR) ergänzen.
  - Retry-/Backoff-Strategien inkl. Dead-Letter-Handling klar definieren.
  - Connector-spezifische Health-Checks und Alerting aufbauen.
- **Langfristig:**
  - SLA-Monitoring mit klaren SLOs (`completionRate`, `mean time to resolve findings`) produktiv verankern.
  - Agenten-Orchestrierung ausbauen, damit Dokumentations-Updates ohne manuelle Trigger ausgelöst werden.

## Assistant / RAG

- **Kurzfristig:**
  - Hinterlege `AZURE_OPENAI_*` Variablen und tausche `generateDocumentDraft` / `assistantService.buildAssistantResponse` gegen echte Azure OpenAI Aufrufe.
  - Verfeinere die Suche nach relevanten Dokumenten mit Vektoren (`KnowledgeNode.embedding`).
- **Mittelfristig:**
  - Implementiere Chunking & Embedding-Pipeline; speichere Embeddings in `KnowledgeNode`.
  - Ergänze `citations` um genaue Abschnitts-IDs / Pfade für Traceability.
- **Langfristig:**
  - Feedback-Loop etablieren (QualityFindings ↔ Assistant Ranking).
  - Differential Privacy & Zugriffskontrollen für RAG-Kontext sicherstellen.

## Compliance Quality Layer

- **Kurzfristig:**
  - `POST /api/compliance/quality/check` in CI/CD integrieren, um Dokumente vor Releases zu prüfen.
- **Mittelfristig:**
  - Regelwerk aus `TemplateSchema` ableiten und dynamisch anwenden.
  - Findings automatisch in Review-Workflow überführen.
- **Langfristig:**
  - Metriken in Analytics Dashboard anzeigen (z. B. Findings pro Kategorie, MTTR für Resolves).
