import type {MessageSendParams} from '@a2a-js/sdk';

// The agent keys its session (and the user's mistakes) by A2A contextId, so
// every message after the first must carry the contextId the agent returned.
export function withContext(
  params: MessageSendParams,
  contextId: string | undefined,
): MessageSendParams {
  if (!contextId) return params;
  return {...params, message: {...params.message, contextId}};
}

export function contextIdOf(event: unknown): string | undefined {
  const contextId = (event as {contextId?: unknown} | null)?.contextId;
  return typeof contextId === 'string' ? contextId : undefined;
}
