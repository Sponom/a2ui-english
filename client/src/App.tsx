import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {A2uiSurface, MarkdownContext, ReactCatalogComponent} from '@a2ui/react/v0_9';
import {basicCatalog} from '@a2ui/web_core/v0_9/basic_catalog';
import {A2uiClientMessage, MessageProcessor, SurfaceModel} from '@a2ui/web_core/v0_9';
import {renderMarkdown} from '@a2ui/markdown-it';
import {A2UIClient} from './client';

import './App.css';

export function App() {
  const client = useMemo(() => new A2UIClient(), []);
  const sendRef = useRef<(message: A2uiClientMessage | string) => Promise<void>>(null);

  // Button actions from any surface go straight back to the agent.
  const processor = useMemo(
    () =>
      new MessageProcessor<ReactCatalogComponent>([basicCatalog], action => {
        sendRef.current?.({version: 'v0.9', action});
      }),
    [],
  );

  const [surfaces, setSurfaces] = useState<SurfaceModel<ReactCatalogComponent>[]>([]);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agentText, setAgentText] = useState('');

  useEffect(() => {
    const created = processor.onSurfaceCreated(s => setSurfaces(prev => [...prev, s]));
    const deleted = processor.onSurfaceDeleted(id =>
      setSurfaces(prev => prev.filter(s => s.id !== id)),
    );
    return () => {
      created.unsubscribe();
      deleted.unsubscribe();
    };
  }, [processor]);

  const send = useCallback(
    async (message: A2uiClientMessage | string) => {
      setRequesting(true);
      setError(null);
      setAgentText('');
      // One exercise at a time: clear the previous screens before the next answer.
      Array.from(processor.model.surfacesMap.keys()).forEach(id =>
        processor.model.deleteSurface(id),
      );
      try {
        await client.send(message, chunk => processor.processMessages(chunk), setAgentText);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setRequesting(false);
      }
    },
    [client, processor],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  // The agent opens with the start screen.
  useEffect(() => {
    send('Start');
  }, [send]);

  return (
    <MarkdownContext.Provider value={renderMarkdown}>
      <div className="shell">
        <h1 className="app-title">English Trainer</h1>
        {requesting && (
          <div className="pending">
            <div className="spinner" />
            <div className="loading-text">Preparing your exercise...</div>
          </div>
        )}
        {error && <div className="error">{error}</div>}
        {agentText && <p className="agent-text">{agentText}</p>}
        {surfaces.length > 0 && (
          <section className="surfaces">
            {surfaces.map(surface => (
              <A2uiSurface key={surface.id} surface={surface} />
            ))}
          </section>
        )}
      </div>
    </MarkdownContext.Provider>
  );
}
