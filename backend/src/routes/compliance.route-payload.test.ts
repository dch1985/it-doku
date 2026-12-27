import assert from 'node:assert/strict';
import complianceRouter from './compliance.js';
import { complianceService } from '../services/compliance.service.js';

type CapturedPayload = Record<string, unknown> | undefined;

type MockResponse = {
  statusCode: number;
  body: unknown;
  status: (code: number) => MockResponse;
  json: (payload: unknown) => MockResponse;
};

function createMockResponse(): MockResponse {
  return {
    statusCode: 200,
    body: undefined,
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

function getPatchHandler(path: string) {
  const layer = (complianceRouter as any).stack.find(
    (entry: any) => entry?.route?.path === path && entry?.route?.methods?.patch,
  );

  if (!layer) {
    throw new Error(`PATCH handler not found for path ${path}`);
  }

  return layer.route.stack[layer.route.stack.length - 1].handle as (
    req: any,
    res: MockResponse,
  ) => Promise<void>;
}

async function testReviewPayloadPreservesCommentsWhenOmitted() {
  const handler = getPatchHandler('/reviews/:id');
  const original = complianceService.updateReviewRequest;
  let captured: CapturedPayload;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: Record<string, unknown>) => {
    captured = payload;
    return { ok: true };
  };

  try {
    const req = {
      body: { status: 'approved' },
      params: { id: 'review-1' },
      tenant: { id: 'tenant-1' },
    };
    const res = createMockResponse();

    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal((captured as any).status, 'APPROVED');
    assert.equal((captured as any).tenantId, 'tenant-1');
    assert.equal(Object.prototype.hasOwnProperty.call(captured ?? {}, 'comments'), false);
  } finally {
    (complianceService as any).updateReviewRequest = original;
  }
}

async function testReviewPayloadAllowsExplicitCommentClear() {
  const handler = getPatchHandler('/reviews/:id');
  const original = complianceService.updateReviewRequest;
  let captured: CapturedPayload;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: Record<string, unknown>) => {
    captured = payload;
    return { ok: true };
  };

  try {
    const req = {
      body: { comments: null },
      params: { id: 'review-1' },
      tenant: { id: 'tenant-1' },
    };
    const res = createMockResponse();

    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(Object.prototype.hasOwnProperty.call(captured ?? {}, 'comments'), true);
    assert.equal((captured as any).comments, null);
  } finally {
    (complianceService as any).updateReviewRequest = original;
  }
}

async function testFindingPayloadPreservesResolutionWhenOmitted() {
  const handler = getPatchHandler('/quality/findings/:id');
  const original = complianceService.updateQualityFinding;
  let captured: CapturedPayload;

  (complianceService as any).updateQualityFinding = async (
    _id: string,
    payload: Record<string, unknown>,
  ) => {
    captured = payload;
    return { ok: true };
  };

  try {
    const req = {
      body: { action: 'resolve' },
      params: { id: 'finding-1' },
    };
    const res = createMockResponse();

    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal((captured as any).action, 'RESOLVE');
    assert.equal(Object.prototype.hasOwnProperty.call(captured ?? {}, 'resolution'), false);
  } finally {
    (complianceService as any).updateQualityFinding = original;
  }
}

async function run() {
  await testReviewPayloadPreservesCommentsWhenOmitted();
  await testReviewPayloadAllowsExplicitCommentClear();
  await testFindingPayloadPreservesResolutionWhenOmitted();
  console.log('compliance route payload tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
