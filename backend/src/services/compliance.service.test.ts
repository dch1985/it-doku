import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { complianceService } from './compliance.service.js';
import { prisma } from '../lib/prisma.js';
import { ApplicationError } from '../middleware/errorHandler.js';

type PrismaMockState = {
  qualityFinding: any;
  document: any;
};

const prismaAny = prisma as any;
let originalState: PrismaMockState;

beforeEach(() => {
  originalState = {
    qualityFinding: prismaAny.qualityFinding,
    document: prismaAny.document,
  };

  prismaAny.qualityFinding = {
    findMany: async () => [],
    findUnique: async () => null,
    update: async () => ({}),
    deleteMany: async () => ({ count: 0 }),
    createMany: async () => ({ count: 0 }),
  };

  prismaAny.document = {
    findUnique: async () => null,
  };
});

afterEach(() => {
  prismaAny.qualityFinding = originalState.qualityFinding;
  prismaAny.document = originalState.document;
});

describe('complianceService tenant guards', () => {
  it('scopes quality finding queries by tenant', async () => {
    let whereClause: Record<string, unknown> | null = null;
    prismaAny.qualityFinding.findMany = async (args: any) => {
      whereClause = args.where;
      return [];
    };

    await complianceService.listQualityFindings('tenant-a', 'doc-1');

    assert.deepEqual(whereClause, {
      documentId: 'doc-1',
      OR: [
        { document: { tenantId: 'tenant-a' } },
        { generationJob: { tenantId: 'tenant-a' } },
      ],
    });
  });

  it('rejects quality finding updates across tenants', async () => {
    prismaAny.qualityFinding.findUnique = async () => ({
      id: 'finding-1',
      document: { tenantId: 'tenant-b' },
      generationJob: null,
    });

    await assert.rejects(
      () =>
        complianceService.updateQualityFinding(
          'finding-1',
          { action: 'RESOLVE', resolution: 'done' },
          'tenant-a',
        ),
      (error: unknown) =>
        error instanceof ApplicationError &&
        error.statusCode === 403 &&
        /nicht erlaubt/i.test(error.message),
    );
  });

  it('rejects quality checks for documents in another tenant', async () => {
    prismaAny.document.findUnique = async () => ({
      id: 'doc-2',
      content: 'Owner review',
      title: 'Sensitive document',
      category: 'SECURITY',
      tenantId: 'tenant-b',
    });

    await assert.rejects(
      () => complianceService.runQualityChecks('doc-2', 'tenant-a'),
      (error: unknown) =>
        error instanceof ApplicationError &&
        error.statusCode === 403 &&
        /nicht erlaubt/i.test(error.message),
    );
  });
});
