import assert from 'node:assert/strict';
import test from 'node:test';
import { extractReviewCommentUpdate } from './compliance.route-helpers.js';

test('extractReviewCommentUpdate keeps comments untouched when field is omitted', () => {
  assert.equal(extractReviewCommentUpdate({}), undefined);
  assert.equal(extractReviewCommentUpdate(undefined), undefined);
  assert.equal(extractReviewCommentUpdate(null), undefined);
});

test('extractReviewCommentUpdate allows explicit comment clearing', () => {
  assert.equal(extractReviewCommentUpdate({ comments: null }), null);
});

test('extractReviewCommentUpdate keeps explicit comment values', () => {
  assert.equal(extractReviewCommentUpdate({ comments: 'Review complete' }), 'Review complete');
  assert.equal(extractReviewCommentUpdate({ comments: '' }), '');
});
