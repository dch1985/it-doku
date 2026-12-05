import { useMemo, useState } from 'react';
import { useAutomation } from '@/hooks/useAutomation';
import { useAnalytics } from '@/hooks/useAnalytics';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';

const connectorTypes = ['GIT', 'TICKET_SYSTEM', 'DOCUMENT_REPO', 'CUSTOM'];
const NO_CONNECTOR_VALUE = '__NONE__';

export default function Automate() {
  const {
    connectorsQuery,
    jobsQuery,
    suggestionsQuery,
    createConnector,
    createJob,
    updateSuggestion,
    toggleConnector,
    retryJob,
    cancelJob,
    approveJob,
  } = useAutomation();
  const { data: analyticsData, isLoading: analyticsLoading } = useAnalytics();
  const automationMetrics = analyticsData?.automation;

  const connectorHealth = useMemo(() => {
    const base = { OK: 0, DEGRADED: 0, OFFLINE: 0 };
    if (!automationMetrics?.connectors) {
      return base;
    }
    automationMetrics.connectors.forEach((connector) => {
      base[connector.status] = (base[connector.status] ?? 0) + 1;
    });
    return base;
  }, [automationMetrics?.connectors]);

  const [connectorName, setConnectorName] = useState('');
  const [connectorType, setConnectorType] = useState<string>('GIT');
  const [connectorConfig, setConnectorConfig] = useState('');

  const [jobTitle, setJobTitle] = useState('');
  const [jobIntent, setJobIntent] = useState<string>('CREATE');
  const [jobDocumentId, setJobDocumentId] = useState('');
  const [jobConnectorId, setJobConnectorId] = useState('');
  const [jobPayload, setJobPayload] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState<string>('ALL');

  const filteredJobs = useMemo(() => {
    if (!jobsQuery.data) return [];
    if (jobStatusFilter === 'ALL') return jobsQuery.data;
    return jobsQuery.data.filter((job) => job.status === jobStatusFilter);
  }, [jobsQuery.data, jobStatusFilter]);

  const handleCreateConnector = () => {
    if (!connectorName) {
      return;
    }
    createConnector.mutate({
      name: connectorName,
      type: connectorType,
      config: connectorConfig ? parseMaybeJson(connectorConfig) : undefined,
    });
    setConnectorName('');
    setConnectorConfig('');
  };

  const handleCreateJob = () => {
    createJob.mutate({
      title: jobTitle || 'Automatischer Entwurf',
      intent: jobIntent,
      documentId: jobDocumentId || undefined,
      connectorId: jobConnectorId || undefined,
      payload: jobPayload ? parseMaybeJson(jobPayload) : undefined,
    });
    setJobTitle('');
    setJobDocumentId('');
    setJobConnectorId('');
    setJobPayload('');
  };

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Automatisierung & Effizienz</h1>
        <p className="text-muted-foreground">
          Verbinde Quellen, starte KI-Generierungen und behalte Vorschläge im Blick. Ziel: aktuelle Dokumentation ohne manuellen Aufwand.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {analyticsLoading && (
          <Card>
            <CardHeader>
              <CardTitle>Automation KPI</CardTitle>
              <CardDescription>Lade Kennzahlen…</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-20 animate-pulse rounded-md bg-muted" />
            </CardContent>
          </Card>
        )}
        {automationMetrics && !analyticsLoading && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Jobs gestartet</CardTitle>
                <CardDescription>letzte 7 Tage</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold">{automationMetrics.jobs.started}</p>
                <p className="text-xs text-muted-foreground">Abgeschlossen: {automationMetrics.jobs.completed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Erfolgsquote</CardTitle>
                <CardDescription>Fertigstellungen vs. Fehler</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold">{automationMetrics.jobs.completionRate}%</p>
                <p className="text-xs text-muted-foreground">Fehlgeschlagen: {automationMetrics.jobs.failed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Übernommene Vorschläge</CardTitle>
                <CardDescription>Geschätzte Zeitersparnis</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold">{automationMetrics.suggestions.applied}</p>
                <p className="text-xs text-muted-foreground">≈ {automationMetrics.suggestions.estimatedTimeSavedHours} Stunden</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Connector Health</CardTitle>
                <CardDescription>Aktiv / degradierte / offline</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="flex justify-between">
                  <span>OK</span>
                  <span>{connectorHealth.OK}</span>
                </p>
                <p className="flex justify-between text-amber-500">
                  <span>Degraded</span>
                  <span>{connectorHealth.DEGRADED}</span>
                </p>
                <Separator />
                <p className="flex justify-between text-red-500">
                  <span>Offline</span>
                  <span>{connectorHealth.OFFLINE}</span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Offene Findings: {automationMetrics.findingsOpen}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Quellen-Connectoren</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Verbinde Git-Repositories, Ticket-Systeme oder Wissensspeicher als Grundlage für automatische Dokumentation.
          </p>
          <div className="space-y-3">
            <Input
              placeholder="Connector Name"
              value={connectorName}
              onChange={(event) => setConnectorName(event.target.value)}
            />
            <Select value={connectorType} onValueChange={setConnectorType}>
              <SelectTrigger>
                <SelectValue placeholder="Connector Typ" />
              </SelectTrigger>
              <SelectContent>
                {connectorTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              placeholder="Konfiguration (JSON optional)"
              value={connectorConfig}
              onChange={(event) => setConnectorConfig(event.target.value)}
              className="min-h-[120px]"
            />
            <Button onClick={handleCreateConnector} disabled={createConnector.isPending}>
              Connector speichern
            </Button>
          </div>
          <div className="mt-6 space-y-3">
            <h3 className="font-medium">Connector-Übersicht</h3>
            <ul className="space-y-2">
              {connectorsQuery.data?.map((connector) => (
                <li key={connector.id} className="rounded-lg border p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{connector.name}</span>
                        <Badge variant={connector.isActive ? 'default' : 'secondary'}>
                          {connector.isActive ? 'Aktiv' : 'Inaktiv'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">Typ: {connector.type}</p>
                    </div>
                    <Switch
                      checked={connector.isActive}
                      disabled={toggleConnector.isPending || connector.tenantId == null}
                      onCheckedChange={(checked) => toggleConnector.mutate({ id: connector.id, isActive: checked })}
                      aria-label="Connector aktivieren/deaktivieren"
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Zuletzt aktualisiert: {new Date(connector.updatedAt).toLocaleString()}</p>
                  {connector.tenantId == null && (
                    <p className="text-[11px] text-muted-foreground">
                      Globaler Connector – Änderungen nur über System-Administration möglich.
                    </p>
                  )}
                </li>
              ))}
              {connectorsQuery.data?.length === 0 && (
                <p className="text-sm text-muted-foreground">Noch keine Connectoren hinterlegt.</p>
              )}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Generierungsjobs</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Starte KI-Drafts, Update-Synchronisation oder Qualitätsanalysen. Jobs lassen sich beliebig mit Dokumenten verknüpfen.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Titel / Beschreibung"
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
            />
            <Select value={jobIntent} onValueChange={setJobIntent}>
              <SelectTrigger>
                <SelectValue placeholder="Intent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CREATE">CREATE</SelectItem>
                <SelectItem value="UPDATE">UPDATE</SelectItem>
                <SelectItem value="SUMMARY">SUMMARY</SelectItem>
                <SelectItem value="QUALITY">QUALITY</SelectItem>
              </SelectContent>
            </Select>
            <Input
              placeholder="Dokument-ID (optional)"
              value={jobDocumentId}
              onChange={(event) => setJobDocumentId(event.target.value)}
            />
            <Select
              value={jobConnectorId || NO_CONNECTOR_VALUE}
              onValueChange={(value) => setJobConnectorId(value === NO_CONNECTOR_VALUE ? '' : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Connector (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CONNECTOR_VALUE}>Keiner</SelectItem>
                {connectorsQuery.data?.map((connector) => (
                  <SelectItem key={connector.id} value={connector.id}>
                    {connector.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Textarea
            placeholder="Payload (JSON optional)"
            value={jobPayload}
            onChange={(event) => setJobPayload(event.target.value)}
            className="mt-3 min-h-[120px]"
          />
          <Button className="mt-3" onClick={handleCreateJob} disabled={createJob.isPending}>
            Job starten
          </Button>

          <div className="mt-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-medium">Letzte Jobs</h3>
              <Select value={jobStatusFilter} onValueChange={setJobStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status filtern" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Alle Status</SelectItem>
                  <SelectItem value="PENDING">PENDING</SelectItem>
                  <SelectItem value="RUNNING">RUNNING</SelectItem>
                  <SelectItem value="FAILED">FAILED</SelectItem>
                  <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                  <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
              {filteredJobs.map((job) => (
                <article key={job.id} className="rounded-lg border p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold">{job.intent}</span>
                      {job.error && job.status === 'FAILED' && (
                        <p className="mt-1 text-xs text-destructive">Fehler: {job.error}</p>
                      )}
                    </div>
                    <Badge
                      variant={
                        job.status === 'COMPLETED'
                          ? 'default'
                          : job.status === 'FAILED'
                          ? 'destructive'
                          : job.status === 'CANCELLED'
                          ? 'outline'
                          : 'secondary'
                      }
                    >
                      {job.status}
                    </Badge>
                  </div>
                  {job.resultDraft && (
                    <p className="whitespace-pre-wrap text-xs line-clamp-3">{job.resultDraft}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Erstellt: {new Date(job.createdAt).toLocaleString()}
                  </p>
                  {job.completedAt && (
                    <p className="text-xs text-muted-foreground">
                      Abschluss: {new Date(job.completedAt).toLocaleString()}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {job.status === 'FAILED' && (
                      <Button size="sm" onClick={() => retryJob.mutate({ id: job.id })} disabled={retryJob.isPending}>
                        Erneut starten
                      </Button>
                    )}
                    {['PENDING', 'RUNNING'].includes(job.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => cancelJob.mutate({ id: job.id })}
                        disabled={cancelJob.isPending}
                      >
                        Abbrechen
                      </Button>
                    )}
                    {job.status === 'COMPLETED' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => approveJob.mutate({ id: job.id })}
                        disabled={approveJob.isPending}
                      >
                        Als freigegeben markieren
                      </Button>
                    )}
                  </div>
                </article>
              ))}
              {filteredJobs.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Keine Jobs für den gewählten Filter gefunden.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Update-Vorschläge</h2>
        <p className="text-sm text-muted-foreground mb-4">
          KI schlägt Änderungen vor. Entscheide, ob der Vorschlag übernommen, zurückgestellt oder verworfen wird.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {suggestionsQuery.data?.map((suggestion) => (
            <article key={suggestion.id} className="rounded-lg border p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold leading-snug">{suggestion.title}</h3>
                <Badge>{suggestion.status}</Badge>
              </div>
              {suggestion.summary && <p className="text-xs text-muted-foreground">{suggestion.summary}</p>}
              {suggestion.diffPreview && (
                <pre className="rounded-md bg-muted/60 p-2 text-[11px] overflow-x-auto">
                  {suggestion.diffPreview}
                </pre>
              )}
              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => updateSuggestion.mutate({ id: suggestion.id, payload: { status: 'APPLIED', resolution: 'Übernommen' } })}
                >
                  Übernehmen
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateSuggestion.mutate({ id: suggestion.id, payload: { status: 'DISMISSED', resolution: 'Verworfen' } })}
                >
                  Verwerfen
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">Zuletzt aktualisiert: {new Date(suggestion.updatedAt).toLocaleString()}</p>
            </article>
          ))}
        </div>
        {suggestionsQuery.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Keine offenen Vorschläge – alles auf dem neuesten Stand!</p>
        )}
      </section>
    </div>
  );
}

function parseMaybeJson(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    return value;
  }
}
