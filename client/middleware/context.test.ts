import {expect, test} from 'vitest';
import type {MessageSendParams} from '@a2a-js/sdk';
import {contextIdOf, withContext} from './context';

const params: MessageSendParams = {
  message: {messageId: 'm', role: 'user', parts: [], kind: 'message'},
};

test('first message has no contextId', () => {
  expect(withContext(params, undefined).message.contextId).toBeUndefined();
});

test('later messages reuse the stored contextId', () => {
  expect(withContext(params, 'ctx-1').message.contextId).toBe('ctx-1');
});

test('contextId is read from task and status-update events', () => {
  expect(contextIdOf({kind: 'task', contextId: 'ctx-1'})).toBe('ctx-1');
  expect(contextIdOf({kind: 'status-update', contextId: 'ctx-2'})).toBe('ctx-2');
  expect(contextIdOf({kind: 'other'})).toBeUndefined();
});
