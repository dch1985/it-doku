import assert from 'node:assert/strict';
import test from 'node:test';
import { ApplicationError } from '../../middleware/errorHandler.js';
import { normalizeReviewComments } from '../compliance.js';

test('returns undefined when comments field is omitted', () => {
  const result = normalizeReviewComments({ status: 'APPROVED' });
  assert.equal(result, undefined);
});

test('returns null when comments field is explicitly null', () => {
  const result = normalizeReviewComments({ comments: null });
  assert.equal(result, null);
});

test('returns the provided string when comments field is present', () => {
  const result = normalizeReviewComments({ comments: 'Looks good' });
  assert.equal(result, 'Looks good');
});

test('throws a 400 ApplicationError when comments is not string|null', () => {
  assert.throws(
    () => normalizeReviewComments({ comments: 42 as unknown as string }),
    (error: unknown) => {
      assert.ok(error instanceof ApplicationError);
      assert.equal(error.statusCode, 400);
      return true;
    },
  );
});
