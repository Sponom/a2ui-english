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

const sseOf = (...chunks: unknown[][]) =>
  chunks.map(parts => `data: ${JSON.stringify(parts)}\n\n`).join('');

const stubFetch = (body: string) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, {headers: {'Content-Type': 'text/event-stream'}})),
  );

test('streamed text chunks reach onText joined', async () => {
  stubFetch(sseOf([{kind: 'text', text: 'Hello '}], [{kind: 'text', text: 'world'}]));
  const onText = vi.fn();

  await new A2UIClient().send('Start', undefined, onText);

  expect(onText).toHaveBeenLastCalledWith('Hello world');
});

test('a surface recreated after deleteSurface is forwarded again', async () => {
  const create = {kind: 'data', data: {version: 'v0.9', createSurface: {surfaceId: 'start'}}};
  const remove = {kind: 'data', data: {version: 'v0.9', deleteSurface: {surfaceId: 'start'}}};
  stubFetch(sseOf([create], [remove], [create]));

  const messages = await new A2UIClient().send('Start');

  expect(messages.filter(m => 'createSurface' in m)).toHaveLength(2);
});
