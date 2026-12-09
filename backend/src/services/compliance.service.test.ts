import assert from 'node:assert/strict';
import test from 'node:test';
import { complianceService } from './compliance.service.js';
import { prisma } from '../lib/prisma.js';
import { ApplicationError } from '../middleware/errorHandler.js';

test('listQualityFindings scopes results to the active tenant', async () => {
  const prismaAny = prisma as any;
  const originalModel = prismaAny.qualityFinding;
  const qualityFinding = prismaAny.qualityFinding ?? (prismaAny.qualityFinding = {});
  const originalFindMany = qualityFinding.findMany;
  let receivedArgs: any = null;

  qualityFinding.findMany = async (args: any) => {
    receivedArgs = args;
    return [];
  };

  try {
    await complianceService.listQualityFindings('tenant-a', 'doc-1');

    assert.deepEqual(receivedArgs?.where, {
      OR: [
        { document: { tenantId: 'tenant-a' } },
        { generationJob: { tenantId: 'tenant-a' } },
      ],
      documentId: 'doc-1',
    });
  } finally {
    qualityFinding.findMany = originalFindMany;
    if (originalModel === undefined) {
      delete prismaAny.qualityFinding;
    }
  }
});

test('updateQualityFinding rejects cross-tenant updates', async () => {
  const prismaAny = prisma as any;
  const originalModel = prismaAny.qualityFinding;
  const qualityFinding = prismaAny.qualityFinding ?? (prismaAny.qualityFinding = {});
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

  try {
    await assert.rejects(
      () =>
        complianceService.updateQualityFinding(
          'finding-1',
          { action: 'RESOLVE', resolution: 'fixed' },
          'tenant-a',
        ),
      (error: unknown) =>
        error instanceof ApplicationError &&
        error.statusCode === 403 &&
        /nicht erlaubt/i.test(error.message),
    );

    assert.equal(updateCalled, false);
  } finally {
    qualityFinding.findUnique = originalFindUnique;
    qualityFinding.update = originalUpdate;
    if (originalModel === undefined) {
      delete prismaAny.qualityFinding;
    }
  }
});

test('runQualityChecks blocks access to documents outside tenant scope', async () => {
  const documentModel = prisma.document as any;
  const originalFindFirst = documentModel.findFirst;

  documentModel.findFirst = async () => null;

  try {
    await assert.rejects(
      () => complianceService.runQualityChecks('doc-123', 'tenant-a'),
      (error: unknown) =>
        error instanceof ApplicationError &&
        error.statusCode === 404 &&
        /nicht gefunden oder zugriff verweigert/i.test(error.message),
    );
  } finally {
    documentModel.findFirst = originalFindFirst;
  }
});
