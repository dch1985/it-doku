import assert from 'node:assert/strict';
import test from 'node:test';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

type RouteMethod = 'patch' | 'post' | 'get';
type Handler = (req: any, res: any) => Promise<void>;

function getRouteHandler(path: string, method: RouteMethod): Handler {
  const layer = (complianceRouter as any).stack.find(
    (entry: any) => entry.route?.path === path && entry.route?.methods?.[method]
  );

  if (!layer) {
    throw new Error(`Route ${method.toUpperCase()} ${path} was not found`);
  }

  return layer.route.stack[0].handle as Handler;
}

function createMockResponse() {
  const responseState: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };

  const res = {
    status(code: number) {
      responseState.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      responseState.body = payload;
      return this;
    },
    send(payload: unknown) {
      responseState.body = payload;
      return this;
    },
  };

  return { res, responseState };
}

test('PATCH /reviews/:id does not clear comments when comments are omitted', async () => {
  const handler = getRouteHandler('/reviews/:id', 'patch');
  const original = complianceService.updateReviewRequest;

  let capturedPayload: any;
  complianceService.updateReviewRequest = async (id, payload) => {
    capturedPayload = payload;
    return { id, ...payload } as any;
  };

  try {
    const { res, responseState } = createMockResponse();
    await handler(
      {
        body: { status: 'approved' },
        params: { id: 'review-1' },
        tenant: { id: 'tenant-1' },
      },
      res
    );

    assert.equal(responseState.statusCode, 200);
    assert.equal(capturedPayload.status, 'APPROVED');
    assert.equal(capturedPayload.comments, undefined);
  } finally {
    complianceService.updateReviewRequest = original;
  }
});

test('PATCH /quality/findings/:id preserves undefined resolution when omitted', async () => {
  const handler = getRouteHandler('/quality/findings/:id', 'patch');
  const original = complianceService.updateQualityFinding;

  let capturedChanges: any;
  complianceService.updateQualityFinding = async (id, changes) => {
    capturedChanges = changes;
    return { id, ...changes } as any;
  };

  try {
    const { res, responseState } = createMockResponse();
    await handler(
      {
        body: { action: 'resolve' },
        params: { id: 'finding-1' },
      },
      res
    );

    assert.equal(responseState.statusCode, 200);
    assert.equal(capturedChanges.action, 'RESOLVE');
    assert.equal(capturedChanges.resolution, undefined);
  } finally {
    complianceService.updateQualityFinding = original;
  }
});
