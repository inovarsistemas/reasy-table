import { act, render, screen } from '@testing-library/react-native';

import { Conta } from '.';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true, dismissTo: jest.fn() } }));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

let mockScan: (data: string) => void = () => {};
jest.mock('@/components/qr-camera', () => ({
  QrCamera: ({ onScanned }: { onScanned: (d: string) => void }) => {
    mockScan = onScanned;
    return null;
  },
}));
let mockMode: 'mesa' | 'comanda';
const mockOrder = jest.fn();
jest.mock('@/data/queries', () => ({
  useDeviceModeQuery: () => ({ data: mockMode, error: null, isFetching: false, refetch: jest.fn() }),
  useDeviceOrderQuery: (...a: unknown[]) => {
    mockOrder(...a);
    return { data: { tableNumber: 5, order: null }, error: null, isFetching: false, refetch: jest.fn() };
  },
}));
beforeEach(() => mockOrder.mockClear());

it('só mesas: mostra a mesa, sem câmera', async () => {
  mockMode = 'mesa';
  await render(<Conta initialComanda={null} />);
  expect(screen.getByText('Consumo da mesa')).toBeTruthy();
  expect(screen.queryByText(/Mesa 5/)).toBeNull();
  expect(mockOrder).toHaveBeenLastCalledWith(null, true);
});

it('com comandas: não busca nada até ler, ignora QR estranho e mostra só a comanda lida', async () => {
  mockMode = 'comanda';
  await render(<Conta initialComanda={null} />);
  expect(screen.queryByText(/Consumo/)).toBeNull();
  expect(mockOrder).toHaveBeenLastCalledWith(null, false);
  await act(async () => mockScan('https://exemplo.com/12'));
  expect(screen.getByText(/não é de uma comanda/)).toBeTruthy();
  await act(async () => mockScan('12'));
  expect(screen.getByText('Consumo da comanda')).toBeTruthy();
  expect(screen.getByText('Comanda 12')).toBeTruthy();
  expect(mockOrder).toHaveBeenLastCalledWith(12, true);
});
