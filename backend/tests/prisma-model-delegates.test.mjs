import test from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

const REQUIRED_DELEGATES = [
  'conversationTrace',
  'sourceConnector',
  'generationJob',
  'updateSuggestion',
  'qualityFinding',
  'templateSchema',
  'annotation',
  'traceLink',
  'reviewRequest',
];

test('Prisma client exposes delegates required by automation/compliance routes', async () => {
  const prisma = new PrismaClient();

  try {
    for (const delegate of REQUIRED_DELEGATES) {
      assert.equal(
        delegate in prisma,
        true,
        `Missing Prisma delegate "${delegate}"`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
});
