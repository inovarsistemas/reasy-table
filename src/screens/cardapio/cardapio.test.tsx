import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Cardapio } from '.';

let mockPath = '/cardapio';
jest.mock('expo-router', () => ({ usePathname: () => mockPath, router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('@shopify/flash-list', () => ({
  FlashList: jest.requireActual<typeof import('react-native')>('react-native').FlatList,
}));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

jest.mock('@/waiter/call', () => ({ useWaiterCall: () => ({ calling: false, choose: jest.fn() }) }));

const mockProducts = jest.fn();
jest.mock('@/data/queries', () => ({
  TOP: 'top',
  useCategoriesQuery: () => ({ data: { total: 9, topCount: 0, groups: [{ name: 'Vinhos', count: 3 }] } }),
  useProductsQuery: (...a: unknown[]) => {
    mockProducts(...a);
    return { data: { pages: [{ data: [], total: 0 }] } };
  },
}));

const type = (text: string) => fireEvent.changeText(screen.getByLabelText('Busca'), text);
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const last = () => mockProducts.mock.lastCall;

beforeEach(() => {
  jest.useFakeTimers();
  mockProducts.mockClear();
  mockPath = '/cardapio';
});
afterEach(() => jest.useRealTimers());

it('busca no cardápio inteiro depois que o cliente para de digitar, e limpar volta ao grupo', async () => {
  await render(<Cardapio group="Vinhos" onPick={jest.fn()} />);
  await type('mal');
  await wait(100);
  await type(' malbec ');
  await wait(299);
  expect(last()).toEqual(['Vinhos', '']);
  await wait(1);
  expect(last()).toEqual([undefined, 'malbec']);
  expect(mockProducts).not.toHaveBeenCalledWith(undefined, 'mal');
  expect(screen.getByText('Resultados para “malbec”')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca' }));
  expect(last()).toEqual(['Vinhos', '']);
});

it('escolher um grupo ou ir ao Início limpa a busca; abrir um produto não', async () => {
  const onPick = jest.fn();
  const { rerender } = await render(<Cardapio group="" onPick={onPick} />);
  const value = () => screen.getByLabelText('Busca').props.value;
  await type('malbec');
  await wait(300);
  await fireEvent.press(screen.getByRole('tab', { name: /Vinhos/ }));
  expect(onPick).toHaveBeenCalledWith('Vinhos');
  expect(value()).toBe('');

  await type('malbec');
  mockPath = '/produto/7';
  await rerender(<Cardapio group="Vinhos" onPick={onPick} />);
  expect(value()).toBe('malbec');
  mockPath = '/inicio';
  await rerender(<Cardapio group="Vinhos" onPick={onPick} />);
  expect(value()).toBe('');
});
