import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';

test('PATCH /reviews/:id keeps existing comments when comments are omitted', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousDevAuth = process.env.DEV_AUTH_ENABLED;

  process.env.NODE_ENV = 'development';
  process.env.DEV_AUTH_ENABLED = 'true';

  const { complianceService } = await import('../services/compliance.service.js');
  const { default: complianceRouter } = await import('./compliance.js');

  const originalUpdateReviewRequest = complianceService.updateReviewRequest;
  let capturedPayload: any = null;

  (complianceService as any).updateReviewRequest = async (_id: string, payload: any) => {
    capturedPayload = payload;
    return {
      id: 'review-123',
      status: payload.status ?? 'PENDING',
      comments: 'bestehender kommentar',
    };
  };

  const app = express();
  app.use(express.json());
  app.use('/', complianceRouter);

  const server = app.listen(0);

  try {
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Testserver konnte nicht gestartet werden');
    }

    const response = await fetch(`http://localhost:${address.port}/reviews/review-123`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });

    assert.equal(response.status, 200);
    assert.equal(capturedPayload?.status, 'APPROVED');
    assert.equal(capturedPayload?.comments, undefined);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });

    (complianceService as any).updateReviewRequest = originalUpdateReviewRequest;

    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }

    if (previousDevAuth === undefined) {
      delete process.env.DEV_AUTH_ENABLED;
    } else {
      process.env.DEV_AUTH_ENABLED = previousDevAuth;
    }
  }
});
