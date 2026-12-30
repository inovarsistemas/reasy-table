import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import type { CatalogProduct } from '@/api/types';

import { Cardapio } from '.';

let mockPath = '/cardapio';
jest.mock('expo-router', () => ({ usePathname: () => mockPath, router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('@shopify/flash-list', () => ({
  FlashList: jest.requireActual<typeof import('react-native')>('react-native').FlatList,
}));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

jest.mock('@/waiter/call', () => ({ useWaiterCall: () => ({ calling: false, choose: jest.fn() }) }));

let mockPromoCount: number | undefined;
let mockItems: CatalogProduct[] = [];
const mockProducts = jest.fn();
let mockMenu: object[] = [];
jest.mock('@/data/settings', () => ({ useDeviceSettingsQuery: () => ({ data: { categories: mockMenu } }), useDeviceImage: () => ({}) }));
jest.mock('@/data/queries', () => ({
  useMenuOnly: () => false,
  TOP: 'top',
  PROMO: 'promo',
  useCategoriesQuery: () => ({ data: { total: 9, topCount: 2, promoCount: mockPromoCount, groups: [{ name: 'Vinhos', count: 3 }] } }),
  useProductsQuery: (...a: unknown[]) => {
    mockProducts(...a);
    return { data: { pages: [{ data: mockItems, total: mockItems.length }] } };
  },
}));

const type = (text: string) => fireEvent.changeText(screen.getByLabelText('Busca'), text);
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const last = () => mockProducts.mock.lastCall;

beforeEach(() => {
  jest.useFakeTimers();
  mockProducts.mockClear();
  mockPath = '/cardapio';
  mockPromoCount = undefined;
  mockItems = [];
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

const tabs = () => screen.getAllByRole('tab').map((t) => within(t).getAllByText(/./)[0].props.children);

it('mostra "Promoções" depois de "Mais pedidos", e o preço antigo do produto em promoção', async () => {
  mockPromoCount = 1;
  mockItems = [
    { id: 1, name: 'Coca', price: 5.5, originalPrice: 6.5, groupName: 'Vinhos', questions: [] },
    { id: 2, name: 'Suco', price: 9, originalPrice: null, groupName: 'Vinhos', questions: [] },
  ];
  await render(<Cardapio group="promo" onPick={jest.fn()} />);
  expect(tabs()).toEqual(['Mais pedidos', 'Promoções', 'Todos', 'Vinhos']);
  expect(last()).toEqual(['promo', '']);
  expect(screen.getByRole('button', { name: 'Coca, em promoção, de R$ 6,50 por R$ 5,50' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Suco, R$ 9,00' })).toBeTruthy();
  expect(screen.getAllByText('Promoção')).toHaveLength(1);
});

it.each([0, undefined])('sem promoção hoje (%s), o grupo some e quem estava nele volta para todos', async (count) => {
  mockPromoCount = count;
  await render(<Cardapio group="promo" onPick={jest.fn()} />);
  expect(tabs()).toEqual(['Mais pedidos', 'Todos', 'Vinhos']);
  expect(last()).toEqual([undefined, '']);
});

it('na categoria, mostra só os grupos dela; os destaques ficam na padrão', async () => {
  mockMenu = [
    { id: null, isDefault: true, name: 'Comidas', icon: 'utensils', groups: [] },
    { id: 2, isDefault: false, name: 'Bebidas', icon: 'wine', groups: ['Vinhos'] },
  ];
  mockItems = [{ id: 1, name: 'Malbec', price: 90, isNew: true, groupName: 'Vinhos', questions: [] }];
  const { rerender } = await render(<Cardapio group="Vinhos" onPick={jest.fn()} />);
  expect(screen.getByText('Bebidas')).toBeTruthy();
  expect(tabs()).toEqual(['Vinhos']);
  expect(screen.getByRole('button', { name: 'Malbec, novidade, R$ 90,00' })).toBeTruthy();
  expect(screen.getByText('Novidade')).toBeTruthy();
  await rerender(<Cardapio group="" onPick={jest.fn()} />);
  expect(screen.getByText('Comidas')).toBeTruthy();
  expect(tabs()).toEqual(['Mais pedidos', 'Todos']);
  mockMenu = [];
});
