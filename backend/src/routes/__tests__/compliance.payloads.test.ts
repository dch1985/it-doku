import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeReviewUpdateBody } from '../compliance.payloads.js';

test('normalizeReviewUpdateBody keeps comments untouched when field is absent', () => {
  const result = normalizeReviewUpdateBody({ status: 'approved' });

  assert.equal(result.status, 'APPROVED');
  assert.equal(result.comments, undefined);
});

test('normalizeReviewUpdateBody clears comments when field is explicitly null', () => {
  const result = normalizeReviewUpdateBody({ status: 'REJECTED', comments: null });

  assert.equal(result.status, 'REJECTED');
  assert.equal(result.comments, null);
});

test('normalizeReviewUpdateBody preserves provided comments', () => {
  const result = normalizeReviewUpdateBody({
    status: 'changes_requested',
    comments: 'Bitte Nachweise ergänzen',
  });

  assert.equal(result.status, 'CHANGES_REQUESTED');
  assert.equal(result.comments, 'Bitte Nachweise ergänzen');
});
