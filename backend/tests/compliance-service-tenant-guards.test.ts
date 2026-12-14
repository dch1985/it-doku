import assert from 'node:assert/strict';
import test from 'node:test';
import { prisma } from '../src/lib/prisma.js';
import { complianceService } from '../src/services/compliance.service.js';

function ensureDelegate(name: string) {
  if (!(prisma as any)[name]) {
    (prisma as any)[name] = {};
  }
}

test('complianceService.listQualityFindings scopes queries by tenant ownership', async () => {
  ensureDelegate('qualityFinding');
  const originalFindMany = (prisma as any).qualityFinding.findMany;
  let capturedArgs: any = null;

  (prisma as any).qualityFinding.findMany = async (args: any) => {
    capturedArgs = args;
    return [];
  };

  try {
    await complianceService.listQualityFindings('tenant-a', 'doc-1');

    assert.deepEqual(capturedArgs.where.documentId, 'doc-1');
    assert.deepEqual(capturedArgs.where.OR, [
      { document: { tenantId: 'tenant-a' } },
      { generationJob: { tenantId: 'tenant-a' } },
    ]);
  } finally {
    (prisma as any).qualityFinding.findMany = originalFindMany;
  }
});

test('complianceService.updateQualityFinding blocks cross-tenant updates', async () => {
  ensureDelegate('qualityFinding');
  const originalFindUnique = (prisma as any).qualityFinding.findUnique;
  const originalUpdate = (prisma as any).qualityFinding.update;
  let updateCalled = false;

  (prisma as any).qualityFinding.findUnique = async () => ({
    id: 'finding-1',
    document: { tenantId: 'tenant-b' },
    generationJob: null,
  });
  (prisma as any).qualityFinding.update = async () => {
    updateCalled = true;
    return { id: 'finding-1' };
  };

  try {
    await assert.rejects(
      () =>
        complianceService.updateQualityFinding('finding-1', 'tenant-a', {
          action: 'RESOLVE',
          resolution: 'resolved',
        }),
      /Quality Finding wurde nicht gefunden/,
    );
    assert.equal(updateCalled, false);
  } finally {
    (prisma as any).qualityFinding.findUnique = originalFindUnique;
    (prisma as any).qualityFinding.update = originalUpdate;
  }
});

test('complianceService.runQualityChecks blocks cross-tenant document access', async () => {
  ensureDelegate('document');
  ensureDelegate('qualityFinding');

  const originalDocumentFindUnique = (prisma as any).document.findUnique;
  const originalDeleteMany = (prisma as any).qualityFinding.deleteMany;
  const originalCreateMany = (prisma as any).qualityFinding.createMany;
  let deleteCalled = false;
  let createCalled = false;

  (prisma as any).document.findUnique = async () => ({
    id: 'doc-1',
    content: '<p>sample</p>',
    title: 'Document',
    category: 'SECURITY',
    tenantId: 'tenant-b',
  });
  (prisma as any).qualityFinding.deleteMany = async () => {
    deleteCalled = true;
    return { count: 0 };
  };
  (prisma as any).qualityFinding.createMany = async () => {
    createCalled = true;
    return { count: 0 };
  };

  try {
    await assert.rejects(
      () => complianceService.runQualityChecks('doc-1', 'tenant-a'),
      /Zugriff auf dieses Dokument ist nicht erlaubt/,
    );

    assert.equal(deleteCalled, false);
    assert.equal(createCalled, false);
  } finally {
    (prisma as any).document.findUnique = originalDocumentFindUnique;
    (prisma as any).qualityFinding.deleteMany = originalDeleteMany;
    (prisma as any).qualityFinding.createMany = originalCreateMany;
  }
});
