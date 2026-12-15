import assert from 'node:assert/strict';
import test from 'node:test';
import type { RequestHandler } from 'express';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

function getUpdateReviewHandler(): RequestHandler {
  const routerStack = (complianceRouter as any).stack as Array<any>;
  const routeLayer = routerStack.find(
    (layer) => layer?.route?.path === '/reviews/:id' && layer?.route?.methods?.patch
  );

  if (!routeLayer?.route?.stack?.[0]?.handle) {
    throw new Error('PATCH /reviews/:id handler not found');
  }

  return routeLayer.route.stack[0].handle as RequestHandler;
}

function createMockResponse() {
  const state: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };

  const response = {
    status(code: number) {
      state.statusCode = code;
      return response;
    },
    json(body: unknown) {
      state.body = body;
      return response;
    },
  };

  return { response: response as any, state };
}

test('PATCH /reviews/:id keeps comments undefined on status-only updates', async () => {
  const handler = getUpdateReviewHandler();
  const originalUpdateReviewRequest = complianceService.updateReviewRequest;
  let capturedPayload: unknown;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: unknown) => {
    capturedPayload = payload;
    return { id: 'review-1', ...(payload as Record<string, unknown>) };
  };

  try {
    const { response, state } = createMockResponse();

    await handler(
      {
        params: { id: 'review-1' },
        body: { status: 'APPROVED' },
        tenant: { id: 'tenant-1' },
      } as any,
      response,
      (() => undefined) as any,
    );

    assert.equal(state.statusCode, 200);
    assert.equal((capturedPayload as any).status, 'APPROVED');
    assert.equal((capturedPayload as any).comments, undefined);
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdateReviewRequest;
  }
});

test('PATCH /reviews/:id forwards explicit null comments to clear them', async () => {
  const handler = getUpdateReviewHandler();
  const originalUpdateReviewRequest = complianceService.updateReviewRequest;
  let capturedPayload: unknown;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: unknown) => {
    capturedPayload = payload;
    return { id: 'review-1', ...(payload as Record<string, unknown>) };
  };

  try {
    const { response, state } = createMockResponse();

    await handler(
      {
        params: { id: 'review-1' },
        body: { comments: null },
        tenant: { id: 'tenant-1' },
      } as any,
      response,
      (() => undefined) as any,
    );

    assert.equal(state.statusCode, 200);
    assert.equal((capturedPayload as any).comments, null);
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdateReviewRequest;
  }
});
