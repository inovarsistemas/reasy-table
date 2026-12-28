import { decodeBase64Url, encodeBase64Url } from './base64url';

const bytes = (...n: number[]) => new Uint8Array(n);

describe('base64url', () => {
  it.each([
    [bytes(), ''],
    [bytes(0xff), '_w'],
    [bytes(0xfb, 0xff), '-_8'],
    [bytes(1, 2, 3), 'AQID'],
    [new TextEncoder().encode('garçom'), 'Z2Fyw6dvbQ'],
  ])('codifica e decodifica sem padding (%#)', (input, encoded) => {
    expect(encodeBase64Url(input)).toBe(encoded);
    expect(decodeBase64Url(encoded)).toEqual(input);
  });

  it('ida e volta com 32 bytes aleatórios', () => {
    const input = Uint8Array.from({ length: 32 }, (_, i) => (i * 73 + 11) % 256);
    expect(decodeBase64Url(encodeBase64Url(input))).toEqual(input);
  });

  it('aceita padding na entrada', () => {
    expect(decodeBase64Url('AQI=')).toEqual(bytes(1, 2));
  });

  it('rejeita caractere fora do alfabeto base64url', () => {
    expect(() => decodeBase64Url('ab+c')).toThrow();
    expect(() => decodeBase64Url('a')).toThrow();
  });
});
