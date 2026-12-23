import assert from 'node:assert/strict';
import test from 'node:test';

import {
  normalizeFindingUpdateBody,
  normalizeReviewUpdateBody,
} from './compliance.request-normalizers.js';

test('normalizeReviewUpdateBody keeps comments undefined when omitted', () => {
  const normalized = normalizeReviewUpdateBody({ status: 'approved' });

  assert.equal(normalized.status, 'APPROVED');
  assert.equal(normalized.comments, undefined);
});

test('normalizeReviewUpdateBody allows explicit comment clearing', () => {
  const normalized = normalizeReviewUpdateBody({ status: 'PENDING', comments: null });

  assert.equal(normalized.status, 'PENDING');
  assert.equal(normalized.comments, null);
});

test('normalizeFindingUpdateBody keeps resolution undefined when omitted', () => {
  const normalized = normalizeFindingUpdateBody({ action: 'resolve' });

  assert.equal(normalized.action, 'RESOLVE');
  assert.equal(normalized.resolution, undefined);
});

test('normalizeFindingUpdateBody keeps explicit null resolution', () => {
  const normalized = normalizeFindingUpdateBody({ action: 'reopen', resolution: null });

  assert.equal(normalized.action, 'REOPEN');
  assert.equal(normalized.resolution, null);
});
