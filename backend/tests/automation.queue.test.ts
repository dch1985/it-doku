import assert from 'node:assert/strict';
import test from 'node:test';

import { createServiceBusSubscriber, type GenerationJobMessage } from '../src/lib/automation.queue.js';

test('createServiceBusSubscriber forwards queue messages to the handler', async () => {
  let received: GenerationJobMessage | null = null;
  const subscriber = createServiceBusSubscriber(async (message) => {
    received = message;
  });

  const payload: GenerationJobMessage = { jobId: 'job-forward-1', tenantId: 'tenant-a' };
  await subscriber.processMessage({ body: payload } as any);

  assert.deepEqual(received, payload);
});

test('createServiceBusSubscriber rethrows handler errors to avoid silent message loss', async () => {
  const expectedError = new Error('handler-failed');
  const subscriber = createServiceBusSubscriber(async () => {
    throw expectedError;
  });

  const originalConsoleError = console.error;
  const consoleCalls: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    consoleCalls.push(args);
  };

  try {
    await assert.rejects(
      async () => subscriber.processMessage({ body: { jobId: 'job-fail-1' } } as any),
      expectedError
    );
    assert.ok(
      consoleCalls.some((args) => String(args[0]).includes('Fehler beim Verarbeiten einer Service Bus Nachricht'))
    );
  } finally {
    console.error = originalConsoleError;
  }
});
