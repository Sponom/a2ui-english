import {afterEach, expect, test, vi} from 'vitest';
import {A2UIClient} from './client';

afterEach(() => vi.unstubAllGlobals());

test('text parts reach onText and are not treated as UI messages', async () => {
  const sse = `data: ${JSON.stringify([{kind: 'text', text: "I'm sorry, I'm having trouble"}])}\n\n`;
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(sse, {headers: {'Content-Type': 'text/event-stream'}})),
  );
  const onChunk = vi.fn();
  const onText = vi.fn();

  await new A2UIClient().send('Start', onChunk, onText);

  expect(onText).toHaveBeenCalledWith("I'm sorry, I'm having trouble");
  expect(onChunk).not.toHaveBeenCalled();
});
