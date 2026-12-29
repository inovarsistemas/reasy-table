import { act, render, screen } from '@testing-library/react-native';

import { Conta } from '.';

jest.mock('expo-router', () => ({ router: {}, usePathname: () => '/conta', useFocusEffect: () => undefined }));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
jest.mock('@/waiter/call', () => ({ useWaiterCall: () => ({ calling: false, call: jest.fn() }) }));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

let mockScan: (data: string) => void = () => {};
jest.mock('@/components/qr-camera', () => ({
  QrCamera: ({ onScanned }: { onScanned: (d: string) => void }) => {
    mockScan = onScanned;
    return null;
  },
}));
let mockMode: 'mesa' | 'comanda' | 'comanda-mesa';
const mockOrder = jest.fn();
let mockBill: object | null = null;
jest.mock('@/data/queries', () => ({
  useDeviceModeQuery: () => ({ data: mockMode, error: null, isFetching: false, refetch: jest.fn() }),
  useDeviceOrderQuery: (...a: unknown[]) => {
    mockOrder(...a);
    return { data: { tableNumber: 5, order: mockBill }, error: null, isFetching: false, refetch: jest.fn() };
  },
}));
beforeEach(() => mockOrder.mockClear());

it('só mesas: mostra a mesa, sem câmera', async () => {
  mockMode = 'mesa';
  await render(<Conta initialComanda={null} />);
  expect(screen.getByText('Consumo da mesa')).toBeTruthy();
  expect(mockOrder).toHaveBeenLastCalledWith(null, true);
});

it('com comandas: não busca nada até ler, ignora QR estranho e mostra só a comanda lida', async () => {
  mockMode = 'comanda-mesa';
  await render(<Conta initialComanda={null} />);
  expect(screen.queryByText(/Consumo/)).toBeNull();
  expect(mockOrder).toHaveBeenLastCalledWith(null, false);
  await act(async () => mockScan('https://exemplo.com/12'));
  expect(screen.getByText(/não é de uma comanda/)).toBeTruthy();
  await act(async () => mockScan('12'));
  expect(screen.getByText('Consumo da comanda 12')).toBeTruthy();
  expect(mockOrder).toHaveBeenLastCalledWith(12, true);
});

it('mostra os itens, o total e de onde vem a diferença para o subtotal', async () => {
  mockMode = 'mesa';
  mockBill = {
    status: 'aberta', subtotal: 60, discountValue: 5, serviceValue: 6, servicePercent: 10, surcharge: 0, total: 61,
    items: [{ uuid: 'a', productId: 7, productName: 'Burger', quantity: 2, total: 60, note: 'sem cebola', answers: [] }],
  };
  await render(<Conta initialComanda={null} />);
  expect(screen.getByText('Burger')).toBeTruthy();
  expect(screen.getByText('Quantidade: 2')).toBeTruthy();
  expect(screen.getByText(/sem cebola/)).toBeTruthy();
  expect(screen.getByText(/^R\$\s61,00$/)).toBeTruthy();
  expect(screen.getByText(/Subtotal: R\$\s60,00.*Taxa de serviço \(10%\): R\$\s6,00.*Desconto: -R\$\s5,00/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Pedir a conta' })).toBeTruthy();
  mockBill = null;
});
