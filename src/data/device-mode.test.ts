import { deviceMode, deviceModeLabel } from './device-mode';

const settings = (usesTables: boolean, usesComandas: boolean, comandaTableEnabled: boolean) => ({
  usesTables,
  usesComandas,
  comandaTableEnabled,
});

it.each([
  ['só mesas', settings(true, false, false), 'mesa'],
  ['"Mesa na comanda" sem comandas não muda nada', settings(true, false, true), 'mesa'],
  ['só comandas', settings(false, true, false), 'comanda'],
  ['comandas com mesa', settings(false, true, true), 'comanda-mesa'],
  ['mesas e comandas: valem as comandas', settings(true, true, false), 'comanda'],
  ['mesas e comandas, com mesa na comanda', settings(true, true, true), 'comanda-mesa'],
  ['Reasy que ainda não informa', null, 'mesa'],
])('%s', (_, from, mode) => {
  expect(deviceMode(from)).toBe(mode);
});

it('os ajustes separam "só mesas" de "o Reasy não informa"', () => {
  expect(deviceModeLabel(settings(true, false, false))).toBe('Só mesas');
  expect(deviceModeLabel(null)).toMatch(/ainda não informa/);
});
