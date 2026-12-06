import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeReviewCommentsField } from './compliance.utils.js';

test('normalizeReviewCommentsField returns undefined when comments is omitted', () => {
  const result = normalizeReviewCommentsField({} as { comments?: string | null });
  assert.equal(result, undefined);
});

test('normalizeReviewCommentsField preserves explicit null for comments', () => {
  const result = normalizeReviewCommentsField({ comments: null });
  assert.equal(result, null);
});

test('normalizeReviewCommentsField preserves explicit comment text', () => {
  const result = normalizeReviewCommentsField({ comments: 'Looks good' });
  assert.equal(result, 'Looks good');
});
