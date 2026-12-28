import { parsePairingQr } from './pairing';

const valid = { v: 1, centralId: 'b1c5', host: '192.168.0.10', port: 7700, code: '483920' };

describe('parsePairingQr (§4)', () => {
  it('lê o QR do PDV', () => {
    expect(parsePairingQr(JSON.stringify(valid))).toEqual(valid);
  });

  it.each([
    ['texto qualquer', 'https://exemplo.com'],
    ['versão desconhecida', JSON.stringify({ ...valid, v: 2 })],
    ['sem código', JSON.stringify({ ...valid, code: '' })],
    ['porta inválida', JSON.stringify({ ...valid, port: 70000 })],
    ['porta como texto', JSON.stringify({ ...valid, port: '7700' })],
    ['sem host', JSON.stringify({ ...valid, host: undefined })],
  ])('recusa %s', (_, raw) => {
    expect(parsePairingQr(raw)).toBeNull();
  });
});
