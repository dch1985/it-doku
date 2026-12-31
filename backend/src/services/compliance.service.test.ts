import assert from 'node:assert/strict';
import test from 'node:test';
import { prisma } from '../lib/prisma.js';
import { ApplicationError } from '../middleware/errorHandler.js';
import { complianceService } from './compliance.service.js';

test('listQualityFindings scopes tenant queries to tenant-owned findings', async () => {
  const prismaAny = prisma as any;
  const originalQualityFinding = prismaAny.qualityFinding;
  const qualityFinding = {
    ...(originalQualityFinding ?? {}),
  } as any;
  const originalFindMany = qualityFinding.findMany;
  let capturedArgs: any = null;

  qualityFinding.findMany = async (args: any) => {
    capturedArgs = args;
    return [];
  };
  prismaAny.qualityFinding = qualityFinding;

  try {
    await complianceService.listQualityFindings('tenant-a');

    assert.equal(capturedArgs?.where?.OR?.length, 2);
    assert.deepEqual(capturedArgs.where.OR[0], { document: { tenantId: 'tenant-a' } });
    assert.deepEqual(capturedArgs.where.OR[1], { generationJob: { tenantId: 'tenant-a' } });
  } finally {
    qualityFinding.findMany = originalFindMany;
    prismaAny.qualityFinding = originalQualityFinding;
  }
});

test('updateQualityFinding rejects cross-tenant updates', async () => {
  const prismaAny = prisma as any;
  const originalQualityFinding = prismaAny.qualityFinding;
  const qualityFinding = {
    ...(originalQualityFinding ?? {}),
  } as any;
  const originalFindUnique = qualityFinding.findUnique;
  const originalUpdate = qualityFinding.update;
  let updateCalled = false;

  qualityFinding.findUnique = async () => ({
    id: 'finding-1',
    document: { tenantId: 'tenant-b' },
    generationJob: null,
  });
  qualityFinding.update = async () => {
    updateCalled = true;
    return {};
  };
  prismaAny.qualityFinding = qualityFinding;

  try {
    await assert.rejects(
      complianceService.updateQualityFinding('finding-1', 'tenant-a', { action: 'RESOLVE' }),
      (error: unknown) => {
        assert.ok(error instanceof ApplicationError);
        assert.equal(error.statusCode, 403);
        return true;
      },
    );
    assert.equal(updateCalled, false);
  } finally {
    qualityFinding.findUnique = originalFindUnique;
    qualityFinding.update = originalUpdate;
    prismaAny.qualityFinding = originalQualityFinding;
  }
});

test('runQualityChecks rejects documents from other tenants', async () => {
  const prismaAny = prisma as any;
  const originalDocument = prismaAny.document;
  const originalQualityFinding = prismaAny.qualityFinding;
  const documentDelegate = {
    ...(originalDocument ?? {}),
  } as any;
  const qualityFinding = {
    ...(originalQualityFinding ?? {}),
  } as any;

  const originalFindUnique = documentDelegate.findUnique;
  const originalDeleteMany = qualityFinding.deleteMany;
  let deleteCalled = false;

  documentDelegate.findUnique = async () => ({
    id: 'doc-1',
    title: 'Other tenant doc',
    content: '<p>secret</p>',
    category: 'SECURITY',
    tenantId: 'tenant-b',
  });
  qualityFinding.deleteMany = async () => {
    deleteCalled = true;
    return { count: 0 };
  };
  prismaAny.document = documentDelegate;
  prismaAny.qualityFinding = qualityFinding;

  try {
    await assert.rejects(
      complianceService.runQualityChecks('doc-1', 'tenant-a'),
      (error: unknown) => {
        assert.ok(error instanceof ApplicationError);
        assert.equal(error.statusCode, 403);
        return true;
      },
    );
    assert.equal(deleteCalled, false);
  } finally {
    documentDelegate.findUnique = originalFindUnique;
    qualityFinding.deleteMany = originalDeleteMany;
    prismaAny.document = originalDocument;
    prismaAny.qualityFinding = originalQualityFinding;
  }
});
