import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';

import { approveJobHandler, updateSuggestionHandler } from './automation.js';
import { automationService } from '../services/automation.service.js';

type MockResponse = Response & {
  statusCode: number;
  body: unknown;
};

function createMockResponse(): MockResponse {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };

  return res as unknown as MockResponse;
}

test('approveJobHandler returns 404 when job belongs to another tenant', async (t) => {
  const originalGetJobWithDetails = automationService.getJobWithDetails;
  const originalApproveJob = automationService.approveJob;

  t.after(() => {
    automationService.getJobWithDetails = originalGetJobWithDetails;
    automationService.approveJob = originalApproveJob;
  });

  let approveCalled = false;

  automationService.getJobWithDetails = (async () => ({ id: 'job-1', tenantId: 'tenant-b' })) as any;
  automationService.approveJob = (async () => {
    approveCalled = true;
    return { id: 'job-1', status: 'COMPLETED' };
  }) as any;

  const req = {
    params: { id: 'job-1' },
    tenant: { id: 'tenant-a' },
  } as unknown as Request;
  const res = createMockResponse();

  await approveJobHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { error: 'Job nicht gefunden' });
  assert.equal(approveCalled, false);
});

test('approveJobHandler approves jobs for the active tenant', async (t) => {
  const originalGetJobWithDetails = automationService.getJobWithDetails;
  const originalApproveJob = automationService.approveJob;

  t.after(() => {
    automationService.getJobWithDetails = originalGetJobWithDetails;
    automationService.approveJob = originalApproveJob;
  });

  let approvedJobId: string | null = null;

  automationService.getJobWithDetails = (async () => ({ id: 'job-2', tenantId: 'tenant-a' })) as any;
  automationService.approveJob = (async (jobId: string) => {
    approvedJobId = jobId;
    return { id: jobId, status: 'COMPLETED' };
  }) as any;

  const req = {
    params: { id: 'job-2' },
    tenant: { id: 'tenant-a' },
  } as unknown as Request;
  const res = createMockResponse();

  await approveJobHandler(req, res);

  assert.equal(approvedJobId, 'job-2');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { id: 'job-2', status: 'COMPLETED' });
});

test('updateSuggestionHandler returns 404 when suggestion belongs to another tenant', async (t) => {
  const originalGetSuggestionWithJob = automationService.getSuggestionWithJob;
  const originalUpdateSuggestion = automationService.updateSuggestion;

  t.after(() => {
    automationService.getSuggestionWithJob = originalGetSuggestionWithJob;
    automationService.updateSuggestion = originalUpdateSuggestion;
  });

  let updateCalled = false;

  automationService.getSuggestionWithJob = (async () => ({
    id: 'suggestion-1',
    generationJob: { id: 'job-3', tenantId: 'tenant-b' },
  })) as any;
  automationService.updateSuggestion = (async () => {
    updateCalled = true;
    return { id: 'suggestion-1', status: 'APPLIED' };
  }) as any;

  const req = {
    params: { id: 'suggestion-1' },
    body: { status: 'APPLIED' },
    tenant: { id: 'tenant-a' },
  } as unknown as Request;
  const res = createMockResponse();

  await updateSuggestionHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { error: 'Suggestion nicht gefunden' });
  assert.equal(updateCalled, false);
});

test('updateSuggestionHandler updates suggestions for the active tenant', async (t) => {
  const originalGetSuggestionWithJob = automationService.getSuggestionWithJob;
  const originalUpdateSuggestion = automationService.updateSuggestion;

  t.after(() => {
    automationService.getSuggestionWithJob = originalGetSuggestionWithJob;
    automationService.updateSuggestion = originalUpdateSuggestion;
  });

  let updateArgs: { id: string; status: string; resolution?: string } | null = null;

  automationService.getSuggestionWithJob = (async () => ({
    id: 'suggestion-2',
    generationJob: { id: 'job-4', tenantId: 'tenant-a' },
  })) as any;
  automationService.updateSuggestion = (async (id: string, changes: { status: string; resolution?: string }) => {
    updateArgs = { id, ...changes };
    return { id, status: changes.status };
  }) as any;

  const req = {
    params: { id: 'suggestion-2' },
    body: { status: 'DISMISSED', resolution: 'duplicate' },
    tenant: { id: 'tenant-a' },
  } as unknown as Request;
  const res = createMockResponse();

  await updateSuggestionHandler(req, res);

  assert.deepEqual(updateArgs, {
    id: 'suggestion-2',
    status: 'DISMISSED',
    resolution: 'duplicate',
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { id: 'suggestion-2', status: 'DISMISSED' });
});
