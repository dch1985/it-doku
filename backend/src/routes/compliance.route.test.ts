import assert from 'node:assert/strict';
import test from 'node:test';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

type RecordedCall = {
  id: string;
  payload: Record<string, unknown>;
};

function getReviewPatchHandler() {
  const layer = (complianceRouter as any).stack.find(
    (entry: any) => entry.route?.path === '/reviews/:id' && entry.route?.methods?.patch,
  );

  if (!layer?.route?.stack?.[0]?.handle) {
    throw new Error('PATCH /reviews/:id handler not found');
  }

  return layer.route.stack[0].handle as (req: any, res: any) => Promise<void>;
}

function createResponseRecorder() {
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
  };
}

test('PATCH /reviews/:id preserves existing comment when comments field is omitted', async () => {
  const calls: RecordedCall[] = [];
  const original = complianceService.updateReviewRequest;
  const handler = getReviewPatchHandler();

  complianceService.updateReviewRequest = (async (id: string, payload: Record<string, unknown>) => {
    calls.push({ id, payload });
    return { id, ...payload };
  }) as typeof complianceService.updateReviewRequest;

  try {
    const req = {
      params: { id: 'review-1' },
      body: { status: 'approved' },
      tenant: { id: 'tenant-1' },
    };
    const res = createResponseRecorder();

    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.id, 'review-1');
    assert.equal(calls[0]?.payload.status, 'APPROVED');
    assert.equal(calls[0]?.payload.comments, undefined);
    assert.equal(calls[0]?.payload.tenantId, 'tenant-1');
  } finally {
    complianceService.updateReviewRequest = original;
  }
});

test('PATCH /reviews/:id forwards explicit null comment as a clear operation', async () => {
  const calls: RecordedCall[] = [];
  const original = complianceService.updateReviewRequest;
  const handler = getReviewPatchHandler();

  complianceService.updateReviewRequest = (async (id: string, payload: Record<string, unknown>) => {
    calls.push({ id, payload });
    return { id, ...payload };
  }) as typeof complianceService.updateReviewRequest;

  try {
    const req = {
      params: { id: 'review-2' },
      body: { status: 'changes_requested', comments: null },
      tenant: { id: 'tenant-1' },
    };
    const res = createResponseRecorder();

    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.id, 'review-2');
    assert.equal(calls[0]?.payload.status, 'CHANGES_REQUESTED');
    assert.equal(calls[0]?.payload.comments, null);
  } finally {
    complianceService.updateReviewRequest = original;
  }
});
