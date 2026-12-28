import { createSseParser, type SseEvent } from './events';

function parse(chunks: string[]) {
  const events: SseEvent[] = [];
  const feed = createSseParser((e) => events.push(e));
  for (const c of chunks) feed(c);
  return events;
}

describe('createSseParser', () => {
  it('lê evento com id, nome e data', () => {
    const events = parse(['id: 42\nevent: order.changed\ndata: {"uuid":"a","revision":42}\n\n']);
    expect(events).toEqual([{ id: '42', event: 'order.changed', data: '{"uuid":"a","revision":42}' }]);
  });

  it('junta um evento que chegou partido em vários pedaços', () => {
    const events = parse(['event: catalog.ch', 'anged\ndata: {"catalogVersion":', '"2026-12-22T10:00:00Z"}\n', '\n']);
    expect(events).toEqual([{ event: 'catalog.changed', data: '{"catalogVersion":"2026-12-22T10:00:00Z"}', id: undefined }]);
  });

  it('ignora o ping e aceita CRLF', () => {
    const events = parse([': ping\r\n\r\n', 'event: resync\r\ndata: {"revision":7}\r\n\r\n']);
    expect(events).toEqual([{ event: 'resync', data: '{"revision":7}', id: undefined }]);
  });

  it('junta várias linhas de data com quebra de linha', () => {
    expect(parse(['data: a\ndata: b\n\n'])).toEqual([{ event: 'message', data: 'a\nb', id: undefined }]);
  });
});
