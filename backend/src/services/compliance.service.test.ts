import assert from 'node:assert/strict';
import test from 'node:test';
import { complianceService } from './compliance.service.js';
import { prisma } from '../lib/prisma.js';
import { ApplicationError } from '../middleware/errorHandler.js';

test('listQualityFindings scopes tenant queries to tenant documents', async () => {
  const prismaAny = prisma as any;
  const originalDocumentFindMany = prismaAny.document.findMany;
  const originalQualityFinding = prismaAny.qualityFinding;

  let capturedFindManyArgs: any;

  try {
    prismaAny.document.findMany = async (args: any) => {
      assert.deepEqual(args, {
        where: { tenantId: 'tenant-a' },
        select: { id: true },
      });
      return [{ id: 'doc-1' }];
    };

    prismaAny.qualityFinding = {
      findMany: async (args: any) => {
        capturedFindManyArgs = args;
        return [{ id: 'finding-1' }];
      },
    };

    const findings = await complianceService.listQualityFindings('tenant-a');

    assert.deepEqual(findings, [{ id: 'finding-1' }]);
    assert.deepEqual(capturedFindManyArgs, {
      where: { documentId: { in: ['doc-1'] } },
      orderBy: { createdAt: 'desc' },
    });
  } finally {
    prismaAny.document.findMany = originalDocumentFindMany;
    prismaAny.qualityFinding = originalQualityFinding;
  }
});

test('updateQualityFinding rejects updates for findings from another tenant document', async () => {
  const prismaAny = prisma as any;
  const originalQualityFinding = prismaAny.qualityFinding;
  const originalDocumentFindUnique = prismaAny.document.findUnique;

  let updateCalled = false;

  try {
    prismaAny.qualityFinding = {
      findUnique: async () => ({
        id: 'finding-1',
        documentId: 'doc-2',
        generationJobId: null,
      }),
      update: async () => {
        updateCalled = true;
        return { id: 'finding-1' };
      },
    };
    prismaAny.document.findUnique = async () => ({
      id: 'doc-2',
      tenantId: 'tenant-b',
    });

    await assert.rejects(
      () => complianceService.updateQualityFinding('finding-1', { action: 'RESOLVE' }, 'tenant-a'),
      (error: unknown) => error instanceof ApplicationError && error.statusCode === 403,
    );

    assert.equal(updateCalled, false);
  } finally {
    prismaAny.qualityFinding = originalQualityFinding;
    prismaAny.document.findUnique = originalDocumentFindUnique;
  }
});

test('runQualityChecks rejects checks for documents in another tenant', async () => {
  const prismaAny = prisma as any;
  const originalDocumentFindUnique = prismaAny.document.findUnique;
  const originalQualityFinding = prismaAny.qualityFinding;

  let deleteManyCalled = false;

  try {
    prismaAny.document.findUnique = async () => ({
      id: 'doc-3',
      tenantId: 'tenant-b',
      content: 'example content',
    });
    prismaAny.qualityFinding = {
      deleteMany: async () => {
        deleteManyCalled = true;
        return { count: 0 };
      },
    };

    await assert.rejects(
      () => complianceService.runQualityChecks('doc-3', 'tenant-a'),
      (error: unknown) => error instanceof ApplicationError && error.statusCode === 403,
    );

    assert.equal(deleteManyCalled, false);
  } finally {
    prismaAny.document.findUnique = originalDocumentFindUnique;
    prismaAny.qualityFinding = originalQualityFinding;
  }
});
