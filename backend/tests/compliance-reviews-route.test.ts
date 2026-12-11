import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import complianceRouter from '../src/routes/compliance.ts';
import { complianceService } from '../src/services/compliance.service.ts';

type ReviewUpdatePayload = {
  status?: string;
  comments?: string | null;
  tenantId?: string | null;
};

type MockResponse = {
  statusCode: number;
  payload: unknown;
  status: (code: number) => MockResponse;
  json: (payload: unknown) => MockResponse;
};

function getReviewPatchHandler() {
  const layer = (complianceRouter as any).stack.find(
    (entry: any) => entry.route?.path === '/reviews/:id' && entry.route?.methods?.patch,
  );

  if (!layer) {
    throw new Error('PATCH /reviews/:id handler konnte nicht gefunden werden');
  }

  return layer.route.stack[0].handle as (req: Request, res: Response) => Promise<void>;
}

async function invokeReviewPatchRoute(body: Record<string, unknown>) {
  const handler = getReviewPatchHandler();
  const originalUpdateReviewRequest = complianceService.updateReviewRequest;
  let forwardedPayload: ReviewUpdatePayload | null = null;

  (complianceService as any).updateReviewRequest = async (
    _id: string,
    payload: ReviewUpdatePayload,
  ) => {
    forwardedPayload = payload;
    return { id: 'review-1', ...payload };
  };

  const req = {
    params: { id: 'review-1' },
    body,
    tenant: { id: 'tenant-1' },
  } as unknown as Request;

  const res: MockResponse = {
    statusCode: 200,
    payload: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.payload = payload;
      return this;
    },
  };

  try {
    await handler(req, res as unknown as Response);
  } finally {
    (complianceService as any).updateReviewRequest = originalUpdateReviewRequest;
  }

  return { forwardedPayload, res };
}

test('PATCH /reviews/:id keeps existing comments when field is omitted', async () => {
  const { forwardedPayload, res } = await invokeReviewPatchRoute({ status: 'approved' });

  assert.equal(res.statusCode, 200);
  assert.equal(forwardedPayload?.status, 'APPROVED');
  assert.equal(forwardedPayload?.comments, undefined);
});

test('PATCH /reviews/:id clears comments when comments=null is explicitly sent', async () => {
  const { forwardedPayload, res } = await invokeReviewPatchRoute({
    status: 'approved',
    comments: null,
  });

  assert.equal(res.statusCode, 200);
  assert.equal(forwardedPayload?.comments, null);
});

test('PATCH /reviews/:id updates comments when a note is provided', async () => {
  const { forwardedPayload, res } = await invokeReviewPatchRoute({
    status: 'approved',
    comments: 'Bitte Compliance-Anhang ergänzen.',
  });

  assert.equal(res.statusCode, 200);
  assert.equal(forwardedPayload?.comments, 'Bitte Compliance-Anhang ergänzen.');
});
