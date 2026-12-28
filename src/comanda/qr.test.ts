import { parseComandaQr } from './qr';

it('aceita só o número da comanda', () => {
  expect(parseComandaQr(' 0012 ')).toBe(12);
  for (const bad of ['', '0', '-3', '1.5', '1234567890', 'comanda 12', 'https://x/12']) expect(parseComandaQr(bad)).toBeNull();
});
