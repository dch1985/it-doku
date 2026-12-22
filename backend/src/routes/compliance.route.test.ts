import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFindingUpdateBody, normalizeReviewUpdateBody } from './compliance.js';

test('normalizeReviewUpdateBody keeps comments undefined when omitted', () => {
  const normalized = normalizeReviewUpdateBody({ status: 'approved' });

  assert.equal(normalized.status, 'APPROVED');
  assert.equal(normalized.comments, undefined);
});

test('normalizeReviewUpdateBody allows explicit comment clearing', () => {
  const normalized = normalizeReviewUpdateBody({ comments: null });

  assert.equal(normalized.status, undefined);
  assert.equal(normalized.comments, null);
});

test('normalizeFindingUpdateBody keeps resolution undefined when omitted', () => {
  const normalized = normalizeFindingUpdateBody({ action: 'RESOLVE' });

  assert.equal(normalized.action, 'RESOLVE');
  assert.equal(normalized.resolution, undefined);
});

test('normalizeFindingUpdateBody allows explicit resolution clearing', () => {
  const normalized = normalizeFindingUpdateBody({ resolution: null });

  assert.equal(normalized.action, undefined);
  assert.equal(normalized.resolution, null);
});
