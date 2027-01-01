import assert from 'node:assert/strict';
import test from 'node:test';
import type { RequestHandler } from 'express';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

type MockResponse = {
  statusCode: number;
  body: unknown;
  res: {
    status: (code: number) => MockResponse['res'];
    json: (payload: unknown) => MockResponse['res'];
  };
};

function createMockResponse(): MockResponse {
  const mock: MockResponse = {
    statusCode: 200,
    body: undefined,
    res: {
      status(code: number) {
        mock.statusCode = code;
        return mock.res;
      },
      json(payload: unknown) {
        mock.body = payload;
        return mock.res;
      },
    },
  };

  return mock;
}

function getReviewPatchHandler(): RequestHandler {
  const layer = (complianceRouter as any).stack.find(
    (entry: any) => entry.route?.path === '/reviews/:id' && entry.route?.methods?.patch,
  );

  if (!layer) {
    throw new Error('PATCH /reviews/:id handler not found');
  }

  return layer.route.stack[0].handle as RequestHandler;
}

test('PATCH /reviews/:id keeps comments untouched when the field is omitted', async () => {
  const handler = getReviewPatchHandler();
  const originalUpdate = complianceService.updateReviewRequest;
  let capturedPayload: Record<string, unknown> | undefined;

  (complianceService as any).updateReviewRequest = async (id: string, payload: Record<string, unknown>) => {
    capturedPayload = payload;
    return { id, status: payload.status, comments: 'existing comment' };
  };

  try {
    const response = createMockResponse();

    await handler(
      {
        body: { status: 'approved' },
        params: { id: 'review-1' },
        tenant: { id: 'tenant-1' },
      } as any,
      response.res as any,
      (() => undefined) as any,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(capturedPayload?.status, 'APPROVED');
    assert.equal(capturedPayload?.comments, undefined);
    assert.equal(capturedPayload?.tenantId, 'tenant-1');
    assert.deepEqual(response.body, {
      id: 'review-1',
      status: 'APPROVED',
      comments: 'existing comment',
    });
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdate;
  }
});

test('PATCH /reviews/:id forwards explicit null comments to clear notes', async () => {
  const handler = getReviewPatchHandler();
  const originalUpdate = complianceService.updateReviewRequest;
  let capturedPayload: Record<string, unknown> | undefined;

  (complianceService as any).updateReviewRequest = async (id: string, payload: Record<string, unknown>) => {
    capturedPayload = payload;
    return { id, comments: payload.comments };
  };

  try {
    const response = createMockResponse();

    await handler(
      {
        body: { comments: null },
        params: { id: 'review-2' },
        tenant: { id: 'tenant-1' },
      } as any,
      response.res as any,
      (() => undefined) as any,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(capturedPayload?.status, undefined);
    assert.equal(capturedPayload?.comments, null);
    assert.equal(capturedPayload?.tenantId, 'tenant-1');
    assert.deepEqual(response.body, { id: 'review-2', comments: null });
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdate;
  }
});
