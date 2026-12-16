import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

type ReviewRouteHandler = (req: Request, res: Response) => Promise<void>;

function getUpdateReviewHandler(): ReviewRouteHandler {
  const routeLayer = (complianceRouter as any).stack.find(
    (layer: any) => layer.route?.path === '/reviews/:id' && layer.route?.methods?.patch,
  );

  assert.ok(routeLayer, 'PATCH /reviews/:id route is missing');

  return routeLayer.route.stack[0].handle as ReviewRouteHandler;
}

function createMockResponse() {
  const state: { statusCode: number; body?: unknown } = { statusCode: 200 };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      state.body = payload;
      return this;
    },
  };

  return { res: res as unknown as Response, state };
}

test('PATCH /reviews/:id keeps existing comments when comments are omitted', async () => {
  const handler = getUpdateReviewHandler();
  const originalUpdate = complianceService.updateReviewRequest;
  let capturedPayload: unknown;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: unknown) => {
    capturedPayload = payload;
    return { id: 'review-1' };
  };

  try {
    const req = {
      params: { id: 'review-1' },
      body: { status: 'APPROVED' },
      tenant: { id: 'tenant-1' },
    } as unknown as Request;
    const { res, state } = createMockResponse();

    await handler(req, res);

    assert.equal(state.statusCode, 200);
    assert.deepEqual(capturedPayload, {
      status: 'APPROVED',
      comments: undefined,
      tenantId: 'tenant-1',
    });
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdate;
  }
});

test('PATCH /reviews/:id allows explicitly clearing comments', async () => {
  const handler = getUpdateReviewHandler();
  const originalUpdate = complianceService.updateReviewRequest;
  let capturedPayload: unknown;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: unknown) => {
    capturedPayload = payload;
    return { id: 'review-1' };
  };

  try {
    const req = {
      params: { id: 'review-1' },
      body: { status: 'APPROVED', comments: null },
      tenant: { id: 'tenant-1' },
    } as unknown as Request;
    const { res, state } = createMockResponse();

    await handler(req, res);

    assert.equal(state.statusCode, 200);
    assert.deepEqual(capturedPayload, {
      status: 'APPROVED',
      comments: null,
      tenantId: 'tenant-1',
    });
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdate;
  }
});
