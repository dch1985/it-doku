import assert from 'node:assert/strict';
import test from 'node:test';
import automationRouter from '../src/routes/automation.js';
import complianceRouter from '../src/routes/compliance.js';
import { automationService } from '../src/services/automation.service.js';
import { complianceService } from '../src/services/compliance.service.js';

type Handler = (req: any, res: any, next: (error?: unknown) => void) => Promise<void> | void;

function getRouteHandler(router: any, path: string, method: 'get' | 'post' | 'patch'): Handler {
  const layer = router.stack.find((entry: any) => entry.route?.path === path && entry.route.methods?.[method]);
  if (!layer) {
    throw new Error(`Route handler not found for ${method.toUpperCase()} ${path}`);
  }
  return layer.route.stack[layer.route.stack.length - 1].handle as Handler;
}

function createMockResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    send(payload?: unknown) {
      this.body = payload;
      return this;
    },
  };
}

test('PATCH /compliance/reviews/:id keeps comments unchanged when comments are omitted', async () => {
  const handler = getRouteHandler(complianceRouter, '/reviews/:id', 'patch');
  const original = complianceService.updateReviewRequest;
  let capturedPayload: any = null;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: any) => {
    capturedPayload = payload;
    return { id: 'review-1', status: payload.status };
  };

  try {
    const req = {
      params: { id: 'review-1' },
      body: { status: 'approved' },
      tenant: { id: 'tenant-a' },
    };
    const res = createMockResponse();

    await handler(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(capturedPayload.status, 'APPROVED');
    assert.equal(capturedPayload.comments, undefined);
    assert.equal(capturedPayload.tenantId, 'tenant-a');
  } finally {
    (complianceService as any).updateReviewRequest = original;
  }
});

test('PATCH /compliance/reviews/:id still allows explicit comment clearing', async () => {
  const handler = getRouteHandler(complianceRouter, '/reviews/:id', 'patch');
  const original = complianceService.updateReviewRequest;
  let capturedPayload: any = null;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: any) => {
    capturedPayload = payload;
    return { id: 'review-1', status: payload.status };
  };

  try {
    const req = {
      params: { id: 'review-1' },
      body: { status: 'approved', comments: null },
      tenant: { id: 'tenant-a' },
    };
    const res = createMockResponse();

    await handler(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(capturedPayload.comments, null);
  } finally {
    (complianceService as any).updateReviewRequest = original;
  }
});

test('POST /automation/jobs/:id/approve denies cross-tenant approval attempts', async () => {
  const handler = getRouteHandler(automationRouter, '/jobs/:id/approve', 'post');
  const originalGetJobWithDetails = automationService.getJobWithDetails;
  const originalApproveJob = automationService.approveJob;
  let approveCalled = false;

  (automationService as any).getJobWithDetails = async () => ({ id: 'job-1', tenantId: 'tenant-b' });
  (automationService as any).approveJob = async () => {
    approveCalled = true;
    return { id: 'job-1' };
  };

  try {
    const req = {
      params: { id: 'job-1' },
      tenant: { id: 'tenant-a' },
    };
    const res = createMockResponse();

    await handler(req, res, () => {});

    assert.equal(res.statusCode, 404);
    assert.equal(approveCalled, false);
  } finally {
    (automationService as any).getJobWithDetails = originalGetJobWithDetails;
    (automationService as any).approveJob = originalApproveJob;
  }
});

test('PATCH /automation/suggestions/:id denies cross-tenant suggestion updates', async () => {
  const handler = getRouteHandler(automationRouter, '/suggestions/:id', 'patch');
  const originalGetSuggestionWithTenantContext = automationService.getSuggestionWithTenantContext;
  const originalUpdateSuggestion = automationService.updateSuggestion;
  let updateCalled = false;

  (automationService as any).getSuggestionWithTenantContext = async () => ({
    id: 'suggestion-1',
    generationJob: { tenantId: 'tenant-b' },
  });
  (automationService as any).updateSuggestion = async () => {
    updateCalled = true;
    return { id: 'suggestion-1' };
  };

  try {
    const req = {
      params: { id: 'suggestion-1' },
      body: { status: 'applied' },
      tenant: { id: 'tenant-a' },
    };
    const res = createMockResponse();

    await handler(req, res, () => {});

    assert.equal(res.statusCode, 404);
    assert.equal(updateCalled, false);
  } finally {
    (automationService as any).getSuggestionWithTenantContext = originalGetSuggestionWithTenantContext;
    (automationService as any).updateSuggestion = originalUpdateSuggestion;
  }
});

test('GET /compliance/quality/findings requires tenant context', async () => {
  const handler = getRouteHandler(complianceRouter, '/quality/findings', 'get');
  const originalListQualityFindings = complianceService.listQualityFindings;
  const originalConsoleError = console.error;
  let listCalled = false;

  (complianceService as any).listQualityFindings = async () => {
    listCalled = true;
    return [];
  };
  console.error = () => {};

  try {
    const req = {
      query: {},
      tenant: undefined,
    };
    const res = createMockResponse();

    await handler(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.equal(listCalled, false);
  } finally {
    (complianceService as any).listQualityFindings = originalListQualityFindings;
    console.error = originalConsoleError;
  }
});
