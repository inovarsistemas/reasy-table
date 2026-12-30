import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import type { CatalogProduct } from '@/api/types';

import { Cardapio } from '.';

let mockPath = '/cardapio';
jest.mock('expo-router', () => ({ usePathname: () => mockPath, router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
const ROW = 100;
const mockJump = jest.fn();
// Todas as linhas com a mesma altura e sempre montadas: o que importa aqui é a conta de qual grupo está na tela.
jest.mock('@shopify/flash-list', () => {
  const { useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  const { FlatList } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    FlashList: ({ ref, initialScrollIndex: _, ...props }: { ref?: React.Ref<object>; initialScrollIndex?: number; data: object[]; renderItem: () => null }) => {
      useImperativeHandle(ref, () => ({
        scrollToIndex: mockJump,
        getFirstItemOffset: () => 0,
        computeVisibleIndices: () => ({ startIndex: 0, endIndex: props.data.length - 1 }),
        getLayout: (i: number) => ({ y: i * ROW, height: ROW }),
      }));
      return <FlatList testID="produtos" initialNumToRender={50} {...props} />;
    },
  };
});
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

jest.mock('@/waiter/call', () => ({ useWaiterCall: () => ({ calling: false, choose: jest.fn() }) }));

let mockPromoCount: number | undefined;
let mockGroups = [{ name: 'Vinhos', count: 3 }];
let mockItems: CatalogProduct[] = [];
const mockProducts = jest.fn();
let mockMenu: object[] = [];
jest.mock('@/data/settings', () => ({ useDeviceSettingsQuery: () => ({ data: { categories: mockMenu } }), useDeviceImage: () => ({}) }));
jest.mock('@/data/queries', () => ({
  useMenuOnly: () => false,
  TOP: 'top',
  PROMO: 'promo',
  useCategoriesQuery: () => ({ data: { total: 9, topCount: 2, promoCount: mockPromoCount, groups: mockGroups } }),
  useSearchQuery: (search: string) => {
    mockProducts(search);
    return { data: { pages: [{ data: mockItems, total: mockItems.length }] } };
  },
  // Só o grupo escolhido chegou.
  useGroupsProducts: (groups: string[], at: number) => groups.map((_, i) => (i === at ? { data: { pages: [{ data: mockItems }] } } : {})),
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
  expect(mockProducts).not.toHaveBeenCalled();
  await wait(1);
  expect(last()).toEqual(['malbec']);
  expect(mockProducts).not.toHaveBeenCalledWith('mal');
  expect(screen.queryByTestId('produtos')).toBeTruthy();
  expect(screen.getByRole('tab', { name: /Vinhos/ })).not.toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca' }));
  expect(screen.getByRole('tab', { name: /Vinhos/ })).toBeSelected();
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
  expect(tabs()).toEqual(['Mais pedidos', 'Promoções', 'Vinhos']);
  expect(screen.getByRole('tab', { name: /Promoções/ })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Coca, em promoção, de R$ 6,50 por R$ 5,50' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Suco, R$ 9,00' })).toBeTruthy();
  expect(screen.queryByText('Promoção')).toBeNull();
});

it.each([0, undefined])('sem promoção hoje (%s), o grupo some e quem estava nele vai para o primeiro', async (count) => {
  mockPromoCount = count;
  await render(<Cardapio group="promo" onPick={jest.fn()} />);
  expect(tabs()).toEqual(['Mais pedidos', 'Vinhos']);
  expect(screen.getByRole('tab', { name: /Mais pedidos/ })).toBeSelected();
});

it('na categoria, mostra só os grupos dela; os destaques ficam na padrão', async () => {
  mockMenu = [
    { id: null, isDefault: true, name: 'Comidas', icon: 'utensils', groups: [] },
    { id: 2, isDefault: false, name: 'Bebidas', icon: 'wine', groups: ['Vinhos'] },
  ];
  mockItems = [{ id: 1, name: 'Malbec', price: 90, isNew: true, groupName: 'Vinhos', questions: [] }];
  const { rerender } = await render(<Cardapio group="Vinhos" onPick={jest.fn()} />);
  expect(tabs()).toEqual(['Vinhos']);
  expect(screen.getByRole('button', { name: 'Malbec, novidade, R$ 90,00' })).toBeTruthy();
  expect(screen.getByText('Novidade')).toBeTruthy();
  await rerender(<Cardapio group="" onPick={jest.fn()} />);
  expect(tabs()).toEqual(['Mais pedidos']);
  mockMenu = [];
});

describe('rolagem entre grupos', () => {
  const scroll = (y: number) =>
    fireEvent.scroll(screen.getByTestId('produtos'), {
      nativeEvent: { contentOffset: { x: 0, y }, layoutMeasurement: { width: 800, height: 400 }, contentSize: { width: 800, height: 2300 } },
    });
  // Com o nome no começo, menos no primeiro. Mais pedidos: 0 e 1; Carnes: 2 a 12; Massas: 13 a 20; Vinhos: 21 e 22, que nunca
  // chegam ao topo.
  const grouped = async (group = 'top') => {
    const onPick = jest.fn();
    const view = await render(<Cardapio group={group} onPick={onPick} />);
    return { onPick, go: (g: string) => view.rerender(<Cardapio group={g} onPick={onPick} />) };
  };
  beforeEach(() => {
    mockJump.mockClear();
    mockItems = [1, 2].map((id) => ({ id, name: `P${id}`, price: 9, groupName: 'Carnes', questions: [] }));
    mockGroups = [{ name: 'Carnes', count: 10 }, { name: 'Massas', count: 7 }, { name: 'Vinhos', count: 1 }];
  });
  afterEach(() => {
    mockGroups = [{ name: 'Vinhos', count: 3 }];
  });

  it('entrar no próximo grupo marca ele na coluna, sem pular a lista', async () => {
    const { onPick, go } = await grouped();
    await fireEvent(screen.getByTestId('produtos'), 'scrollBeginDrag');
    await scroll(120);
    expect(onPick).not.toHaveBeenCalled();
    // Falta só a ponta do último produto.
    await scroll(150);
    expect(onPick.mock.calls).toEqual([['Carnes']]);
    await go('Carnes');
    expect(mockJump).not.toHaveBeenCalled();
  });

  it('o nome separa cada grupo do anterior', async () => {
    await grouped();
    expect(screen.getAllByRole('header').map((h) => h.props.children)).toEqual(['Carnes', 'Massas', 'Vinhos']);
  });

  it('no fim da lista, o último grupo é marcado mesmo sem chegar ao topo', async () => {
    const { onPick } = await grouped();
    await fireEvent(screen.getByTestId('produtos'), 'scrollBeginDrag');
    await scroll(1900);
    expect(onPick).toHaveBeenLastCalledWith('Vinhos');
  });

  it('escolher um grupo pula para ele, e o pulo não troca a escolha', async () => {
    const { onPick, go } = await grouped();
    await go('Vinhos');
    expect(mockJump.mock.calls).toEqual([[{ index: 21, animated: false }]]);
    await scroll(1200);
    expect(onPick).not.toHaveBeenCalled();
  });
});
