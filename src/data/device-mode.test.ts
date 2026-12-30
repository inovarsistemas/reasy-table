import { deviceMode, deviceModeLabel } from './device-mode';

const device = (orderMode: 'mesa' | 'comanda' | null) => ({ tableNumber: 5, orderMode, foodEnabled: true });

it('segue o modo que o Reasy informa; sem modo, só o cardápio; Reasy sem a rota, mesa', () => {
  expect(deviceMode(device('mesa'))).toBe('mesa');
  expect(deviceMode(device('comanda'))).toBe('comanda');
  expect(deviceMode(device(null))).toBe('cardapio');
  expect(deviceMode(null)).toBe('mesa');
});

it('os ajustes separam "mesa" de "o Reasy não informa"', () => {
  expect(deviceModeLabel(device('mesa'))).toBe('Mesa');
  expect(deviceModeLabel(null)).toMatch(/ainda não informa/);
});
