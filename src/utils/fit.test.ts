import { fitWord } from './fit';

it('só diminui a palavra comprida, e mais ainda em maiúsculas', () => {
  expect(fitWord('Vinhos e adega', 14, 11)).toBe(14);
  expect(fitWord('acompanhamentos', 15, 11)).toBeCloseTo(11);
  expect(fitWord('ACOMPANHAMENTOS', 15, 11)).toBeCloseTo(8.8);
  expect(fitWord('', 14, 11)).toBe(14);
});
