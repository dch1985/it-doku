import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReviewUpdatePayload } from './compliance.review-utils.ts';

test('buildReviewUpdatePayload keeps existing comments when comments are omitted', () => {
  const payload = buildReviewUpdatePayload({ status: 'approved' });

  assert.equal(payload.status, 'APPROVED');
  assert.equal('comments' in payload, false);
});

test('buildReviewUpdatePayload supports explicit comment clearing', () => {
  const payload = buildReviewUpdatePayload({ status: 'approved', comments: null });

  assert.equal(payload.status, 'APPROVED');
  assert.equal('comments' in payload, true);
  assert.equal(payload.comments, null);
});

test('buildReviewUpdatePayload keeps explicit review notes', () => {
  const payload = buildReviewUpdatePayload({ comments: 'Looks good' });

  assert.equal('status' in payload, false);
  assert.equal(payload.comments, 'Looks good');
});
