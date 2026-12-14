import assert from 'node:assert/strict';
import test from 'node:test';
import { prisma } from '../src/lib/prisma.js';
import { assistantService } from '../src/services/assistant.service.js';

test('assistant conversation continuation rejects cross-tenant/user conversation IDs', async () => {
  const originalFindUnique = (prisma as any).conversation.findUnique;
  const originalUpdate = (prisma as any).conversation.update;
  const originalConversationTrace = (prisma as any).conversationTrace;
  if (!(prisma as any).conversationTrace) {
    (prisma as any).conversationTrace = {};
  }
  const originalTraceCreate = (prisma as any).conversationTrace.create;

  let updateCalled = false;

  (prisma as any).conversation.findUnique = async () => ({
    id: 'conv-1',
    tenantId: 'tenant-b',
    userId: 'user-b',
  });
  (prisma as any).conversation.update = async () => {
    updateCalled = true;
    return {};
  };
  (prisma as any).conversationTrace.create = async () => ({ id: 'trace-1' });

  try {
    await assert.rejects(
      () =>
        assistantService.appendConversation(
          {
            question: 'status?',
            conversationId: 'conv-1',
            tenantId: 'tenant-a',
            userId: 'user-a',
          },
          'answer',
          [],
        ),
      /Zugriff auf diese Konversation ist nicht erlaubt/,
    );

    assert.equal(updateCalled, false);
  } finally {
    (prisma as any).conversation.findUnique = originalFindUnique;
    (prisma as any).conversation.update = originalUpdate;
    if (originalConversationTrace === undefined) {
      delete (prisma as any).conversationTrace;
    } else {
      (prisma as any).conversationTrace.create = originalTraceCreate;
    }
  }
});

test('assistant conversation continuation allows matching tenant/user conversation IDs', async () => {
  const originalFindUnique = (prisma as any).conversation.findUnique;
  const originalUpdate = (prisma as any).conversation.update;
  const originalConversationTrace = (prisma as any).conversationTrace;
  if (!(prisma as any).conversationTrace) {
    (prisma as any).conversationTrace = {};
  }
  const originalTraceCreate = (prisma as any).conversationTrace.create;

  let updateCalled = false;

  (prisma as any).conversation.findUnique = async () => ({
    id: 'conv-1',
    tenantId: 'tenant-a',
    userId: 'user-a',
  });
  (prisma as any).conversation.update = async () => {
    updateCalled = true;
    return {};
  };
  (prisma as any).conversationTrace.create = async () => ({ id: 'trace-1' });

  try {
    const result = await assistantService.appendConversation(
      {
        question: 'status?',
        conversationId: 'conv-1',
        tenantId: 'tenant-a',
        userId: 'user-a',
      },
      'answer',
      [],
    );

    assert.equal(updateCalled, true);
    assert.equal(result.conversationId, 'conv-1');
    assert.equal(result.traceId, 'trace-1');
  } finally {
    (prisma as any).conversation.findUnique = originalFindUnique;
    (prisma as any).conversation.update = originalUpdate;
    if (originalConversationTrace === undefined) {
      delete (prisma as any).conversationTrace;
    } else {
      (prisma as any).conversationTrace.create = originalTraceCreate;
    }
  }
});
