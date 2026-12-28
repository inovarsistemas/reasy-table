import { greeting } from './greeting';

it.each([
  [4, 'Boa noite'],
  [5, 'Bom dia'],
  [11, 'Bom dia'],
  [12, 'Boa tarde'],
  [17, 'Boa tarde'],
  [18, 'Boa noite'],
])('às %i h: %s', (hour, text) => expect(greeting(hour)).toBe(text));
