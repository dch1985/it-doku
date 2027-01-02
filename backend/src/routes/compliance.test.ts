import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeReviewCommentsUpdate } from './compliance.js';

test('normalizeReviewCommentsUpdate keeps missing comments as undefined', () => {
  assert.equal(normalizeReviewCommentsUpdate({ status: 'APPROVED' }), undefined);
});

test('normalizeReviewCommentsUpdate preserves explicit null comments', () => {
  assert.equal(normalizeReviewCommentsUpdate({ comments: null }), null);
});

test('normalizeReviewCommentsUpdate preserves explicit comments text', () => {
  assert.equal(normalizeReviewCommentsUpdate({ comments: 'Looks good' }), 'Looks good');
});
