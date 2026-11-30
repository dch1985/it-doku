# AI Transformation Roadmap

## Aktueller Implementierungsstand (Code-Check: Nov 2026)

- Automations-APIs für Connectoren, Jobs, Retry/Cancel/Approve und Suggestions sind produktiv im Backend vorhanden (`/api/automation/*`).
- Queue-Provider `memory` und `servicebus` sind in `backend/src/lib/automation.queue.ts` implementiert.
- Worker-Betrieb ist über `npm run automation:worker` und Einzelläufe über `npm run automation:job -- <jobId>` verfügbar.
- Compliance-Flows (Schemas, Annotations, Trace Links, Quality Findings, Reviews) laufen über `/api/compliance/*`.
- Knowledge CRUD läuft über `/api/knowledge`; Search liefert `documents` + `knowledge` Scoring über `/api/search`.

## Automatisierung & Queue-Integration

- **Kurzfristig:**
  - Setze `AUTOMATION_RUN_IMMEDIATE=true`, um Jobs im lokalen Speicher synchron zu verarbeiten.
  - Alternativ `AUTOMATION_QUEUE_AUTORUN=true` aktivieren, damit die In-Memory-Queue automatisch `processJob` aufruft.
  - Einzelne Jobs per CLI ausführen: `npm run automation:job -- <jobId>` (oder Worker mit `npm run automation:worker`).
- **Mittelfristig:**
  - Service-Bus-Betrieb härten (Retry-/Backoff-Strategien, Dead-Letter-Monitoring, Alerting auf Queue-Lag).
  - Worker als separaten Prozess/Container im Deployment standardisieren (inkl. zentralem Logging und Health Checks).
  - Queue-Nachrichten mit Versionierung erweitern, um spätere Pipeline-Schritte (z. B. Post-Processing) sicher einzuführen.
- **Langfristig:**
  - Asynchrones Status-Update via WebSocket/SignalR ergänzen.
  - SLA-Monitoring und Retry-Policies (Dead Letter Queue) einführen.
  - MPC-/Agenten-Orchestrierung prüfen, um End-to-End-Automationen ohne manuelle Trigger auszulösen.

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
