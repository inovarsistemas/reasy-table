import { render, screen } from '@testing-library/react-native';

import { hasInfo, hoursLines, openUntil } from './hours';
import { Mais } from '.';

jest.mock('@/components/order/top-bar', () => ({ TopBar: () => null }));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ storeName: 'Casa' }) }));
let mockSettings: object = {};
jest.mock('@/data/settings', () => ({ useDeviceImage: () => ({}), useDeviceSettingsQuery: () => ({ data: mockSettings }) }));

const day = (weekday: number, startTime = '18:00', endTime = '23:00') => ({ weekday, startTime, endTime });

it('junta os dias seguidos de mesmo horário', () => {
  expect(hoursLines([0, 2, 3, 4, 5, 6].map((d) => day(d)))).toEqual([{ days: 'Terça a domingo', times: 'das 18h às 23h' }]);
  expect(hoursLines([0, 1, 2, 3, 4, 5, 6].map((d) => day(d)))).toEqual([{ days: 'Todos os dias', times: 'das 18h às 23h' }]);
  expect(hoursLines([day(1), day(3), day(5, '18:30', '02:00'), day(5, '11:00', '15:00'), day(6, '12:00'), day(0, '12:00')])).toEqual([
    { days: 'Segunda', times: 'das 18h às 23h' },
    { days: 'Quarta', times: 'das 18h às 23h' },
    { days: 'Sexta', times: 'das 11h às 15h e das 18h30 às 2h' },
    { days: 'Sábado e domingo', times: 'das 12h às 23h' },
  ]);
});

it('diz até que horas está aberto, inclusive depois da meia-noite', () => {
  const hours = [day(5, '18:00', '02:30')];
  // 1º de janeiro de 2027 é sexta.
  expect(openUntil(hours, new Date(2027, 0, 1, 17, 59))).toBeNull();
  expect(openUntil(hours, new Date(2027, 0, 1, 18, 0))).toBe('2h30');
  expect(openUntil(hours, new Date(2027, 0, 2, 2, 29))).toBe('2h30');
  expect(openUntil(hours, new Date(2027, 0, 2, 2, 30))).toBeNull();
  expect(openUntil([day(5)], new Date(2027, 0, 1, 23, 0))).toBeNull();
});

it('mostra o que foi cadastrado', async () => {
  const base = { logoImageId: null, wifi: null, openingHours: [], banners: [], waiterOptions: [], categories: [] };
  expect([hasInfo(undefined), hasInfo(null), hasInfo(base), hasInfo({ ...base, openingHours: [day(1)] })]).toEqual([false, false, false, true]);
  mockSettings = { ...base, wifi: { name: 'Salão', password: null } };
  const { rerender } = await render(<Mais />);
  expect(screen.getByText('Salão')).toBeTruthy();
  expect(screen.getByText('Rede sem senha')).toBeTruthy();
  mockSettings = { ...base, openingHours: [day(1)] };
  await rerender(<Mais />);
  expect(screen.getByText('das 18h às 23h')).toBeTruthy();
  expect(screen.queryByText('Wi-Fi para clientes')).toBeNull();
});
