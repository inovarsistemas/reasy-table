/** Abre o app com o layout raiz de verdade, trocando só o estado da conexão. */
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, type RenderRouterResult } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AbasLayout from './app/(cardapio)/(abas)/_layout';
import CardapioRoute from './app/(cardapio)/(abas)/cardapio';
import CardapioLayout from './app/(cardapio)/_layout';
import RootLayout from './app/_layout';
import { cart } from './cart/store';
import { closeOrder, OrderDrawer } from './components/order/drawer';
import { TopBar } from './components/order/top-bar';
import { toast } from './components/toast';
import { openProduct } from './screens/produto/open';

type State = { connection: string };
let mockState: State;
const mockListeners = new Set<() => void>();

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
let mockCategories: object[] = [];
jest.mock('@/data/settings', () => ({
  useDeviceSettingsQuery: () => ({ data: { categories: mockCategories, wifi: { name: 'Salão', password: null }, openingHours: [] } }),
  useDeviceImage: () => ({}),
}));
jest.mock('@/data/queries', () => ({
  useAuthed: () => ({ ready: true, run: jest.fn() }),
  useProductQuery: () => ({ data: undefined }),
  useMenuOnly: () => false,
  useSuggestedProduct: () => undefined,
  useCategoriesQuery: () => ({ data: { groups: [{ name: 'Lanches', count: 2 }, { name: 'Vinhos', count: 3 }] } }),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => undefined }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: ({ children }: { children: React.ReactNode }) => children,
  KeyboardAvoidingView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/screens/cardapio', () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  const { TopBar } = jest.requireActual<typeof import('./components/order/top-bar')>('./components/order/top-bar');
  return {
    Cardapio: ({ group, onPick }: { group: string; onPick: (g: string) => void }) => (
      <>
        <TopBar />
        <T>{`grupo:${group}`}</T>
        <T onPress={() => onPick('Vinhos')}>Escolher vinhos</T>
        <T onPress={() => onPick('')}>Escolher todos</T>
      </>
    ),
  };
});
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
const mockUse = <T,>(pick: (s: State) => T) => {
  const { useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
  // É um hook, mas o Jest só aceita nomes começando com "mock" dentro de jest.mock.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const s = useSyncExternalStore(
    (l) => {
      mockListeners.add(l);
      return () => mockListeners.delete(l);
    },
    () => mockState,
  );
  return pick(s);
};
jest.mock('@/connection/connection-provider', () => ({
  ConnectionProvider: ({ children }: { children: React.ReactNode }) => children,
  useConnection: () => mockUse((s) => ({ status: s.connection, tableNumber: 5 })),
}));

const page = (name: string) =>
  function Page() {
    return <Text>{name}</Text>;
  };

let app: RenderRouterResult;
const settle = () => act(async () => void (await jest.advanceTimersByTimeAsync(100)));
const set = async (next: Partial<State>) => {
  await act(async () => {
    mockState = { ...mockState, ...next };
    mockListeners.forEach((l) => l());
  });
  await settle();
};
const go = async (href: '/inicio' | '/ajustes') => {
  await act(async () => router.push(href));
  await settle();
};
/** O app sempre começa com a conexão em "loading", enquanto lê o que está salvo. */
const open = async (state: State) => {
  mockState = { ...state, connection: 'loading' };
  app = await renderRouter({
    _layout: RootLayout,
    index: page('descanso'),
    '(cardapio)/_layout': CardapioLayout,
    '(cardapio)/(abas)/_layout': AbasLayout,
    '(cardapio)/(abas)/inicio': function Inicio() {
      return <TopBar />;
    },
    '(cardapio)/(abas)/cardapio': CardapioRoute,
    '(cardapio)/(abas)/mais': page('mais'),
    '(cardapio)/revisar': function Revisar() {
      return <OrderDrawer>{null}</OrderDrawer>;
    },
    '(cardapio)/conta': page('conta'),
    '(cardapio)/garcom': page('garcom'),
    ajustes: page('ajustes'),
    'food-desligado': page('desligado'),
    'pdv-nao-encontrado': page('nao encontrado'),
    'pareamento/index': page('parear'),
    'pareamento/manual': page('manual'),
  });
  await settle();
  await set(state);
};
const READY: State = { connection: 'online' };

it('instala: pareia e cai no descanso', async () => {
  await open({ connection: 'unpaired' });
  expect(app.getPathname()).toBe('/pareamento');
  await go('/ajustes');
  expect(app.getPathname()).toBe('/pareamento');
  await set({ connection: 'online' });
  expect(app.getPathname()).toBe('/');
});

it('abre com o PDV fora do ar e vai para o descanso quando ele volta', async () => {
  await open({ connection: 'loading' });
  await set({ connection: 'not-found' });
  expect(app.getPathname()).toBe('/pdv-nao-encontrado');
  await go('/ajustes');
  expect(app.getPathname()).toBe('/ajustes');
  await set({ connection: 'online' });
  expect(app.getPathname()).toBe('/');
});

it('uma queda do PDV durante o uso não tira o cliente da tela', async () => {
  await open(READY);
  await go('/inicio');
  await set({ connection: 'offline' });
  expect(app.getPathname()).toBe('/inicio');
  await set({ connection: 'online' });
  expect(app.getPathname()).toBe('/inicio');
});

it('aparelho revogado durante o uso: volta para o pareamento', async () => {
  await open(READY);
  await go('/inicio');
  await set({ connection: 'unpaired' });
  expect(app.getPathname()).toBe('/pareamento');
});

it('desconecta do PDV pelos ajustes: volta para o pareamento', async () => {
  await open(READY);
  await go('/ajustes');
  await set({ connection: 'unpaired' });
  expect(app.getPathname()).toBe('/pareamento');
});

const tab = async (name: string) => {
  await act(async () => fireEvent.press(screen.getByRole('tab', { name })));
  await settle();
};
const burger = { id: 7, name: 'Burger', price: 30, groupName: 'Burgers' };
const question = { id: 1, description: 'Ponto', required: true, min: 1, max: 1, answers: [] };

it('o produto com perguntas abre numa janela por cima do cardápio, sem trocar de tela', async () => {
  await open(READY);
  await go('/inicio');
  await tab('Cardápio');
  await act(async () => openProduct({ ...burger, questions: [question] }));
  expect(app.getPathname()).toBe('/cardapio');
  expect(screen.getByText('Burger')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Fechar' })));
  expect(screen.queryByText('Burger')).toBeNull();
});

it('o produto sem perguntas abre numa janela, que fecha sozinha se o aparelho é revogado', async () => {
  await open(READY);
  await go('/inicio');
  await act(async () => openProduct({ ...burger, questions: [] }));
  expect(app.getPathname()).toBe('/inicio');
  expect(screen.getByText('Burger')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Fechar' })));
  expect(screen.queryByText('Burger')).toBeNull();
  await act(async () => openProduct({ ...burger, questions: [] }));
  await set({ connection: 'unpaired' });
  await set({ connection: 'online' });
  await go('/inicio');
  expect(screen.queryByText('Burger')).toBeNull();
});

it('o Cardápio guarda o grupo ao trocar de aba, e o atalho do Início manda nele', async () => {
  const pick = async (text: string) => {
    await act(async () => fireEvent.press(screen.getByText(text)));
    await settle();
  };
  await open(READY);
  await go('/inicio');
  await tab('Cardápio');
  await pick('Escolher vinhos');
  await tab('Início');
  await tab('Cardápio');
  expect(screen.getByText('grupo:Vinhos')).toBeTruthy();
  await pick('Escolher todos');
  expect(screen.getByText('grupo:')).toBeTruthy();
  await tab('Início');
  await act(async () => router.navigate({ pathname: '/cardapio', params: { grupo: 'top' } }));
  await settle();
  expect(screen.getByText('grupo:top')).toBeTruthy();
});

it('Mais abre pelo menu lateral', async () => {
  await open(READY);
  await go('/inicio');
  await tab('Sobre');
  expect(app.getPathname()).toBe('/mais');
  expect(screen.getByRole('tab', { name: 'Sobre' })).toBeSelected();
  await tab('Início');
  expect(app.getPathname()).toBe('/inicio');
});

it('com categorias, o menu lateral abre cada uma no primeiro grupo e marca a do grupo aberto', async () => {
  mockCategories = [
    { id: null, isDefault: true, name: 'Cardápio', icon: 'utensils', groups: ['Lanches'] },
    { id: 2, isDefault: false, name: 'Bebidas', icon: 'wine', groups: ['Vinhos'] },
  ];
  await open(READY);
  await go('/inicio');
  await tab('Bebidas');
  expect(screen.getByText('grupo:Vinhos')).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Bebidas' })).toBeSelected();
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Conta' })));
  await settle();
  expect(screen.getByRole('tab', { name: 'Bebidas' })).toBeSelected();
  // "Pedir mais" e "Adicionar mais itens" voltam ao mesmo grupo, e o menu acompanha.
  await act(async () => router.dismissTo('/cardapio'));
  await settle();
  expect(app.getPathname()).toBe('/cardapio');
  expect(screen.getByRole('tab', { name: 'Bebidas' })).toBeSelected();
  await tab('Cardápio');
  expect(app.getPathname()).toBe('/cardapio');
  expect(screen.getByText('grupo:')).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Cardápio' })).toBeSelected();
  await act(async () => fireEvent.press(screen.getByText('Escolher vinhos')));
  await settle();
  expect(screen.getByRole('tab', { name: 'Bebidas' })).toBeSelected();
  mockCategories = [];
});

it('adiciona pela janela, revisa e, depois de enviado, volta para onde estava, com o aviso', async () => {
  const press = async (name: RegExp) => {
    await act(async () => fireEvent.press(screen.getByRole('button', { name })));
    await settle();
  };
  await open(READY);
  await go('/inicio');
  await act(async () => openProduct({ ...burger, questions: [] }));
  await press(/^Adicionar/);
  expect(cart.get().lines).toMatchObject([{ productId: 7, qty: 1 }]);
  await press(/^Enviar pedido$/);
  expect(app.getPathname()).toBe('/revisar');
  await act(async () => {
    toast.success('Pedido enviado com sucesso');
    closeOrder();
    await jest.advanceTimersByTimeAsync(1_000);
  });
  await settle();
  expect(screen.getByText('Pedido enviado com sucesso')).toBeTruthy();
  expect(app.getPathname()).toBe('/inicio');
});

it('parear com outro PDV apaga o pedido em montagem', async () => {
  await open(READY);
  await act(async () => {
    cart.saveLine({ productId: 7, name: 'Burger', groupName: 'B', price: 30, qty: 1, note: '', answers: [], asks: false });
  });
  await set({ connection: 'unpaired' });
  expect(cart.get().lines).toEqual([]);
});

it('a Conta abre por cima e o Cardápio continua como estava', async () => {
  await open(READY);
  await go('/inicio');
  await tab('Cardápio');
  await act(async () => fireEvent.press(screen.getByText('Escolher vinhos')));
  const bill = screen.getByRole('button', { name: 'Conta' });
  const cartButton = screen.getByRole('button', { name: /^Carrinho/ });
  // Um segundo toque, no carrinho, não abre outro painel por cima.
  await act(async () => {
    fireEvent.press(bill);
    fireEvent.press(cartButton);
  });
  await settle();
  expect(app.getPathname()).toBe('/conta');
  expect(screen.getByRole('tab', { name: 'Cardápio' })).toBeSelected();
  expect(screen.queryByRole('tab', { name: 'Conta' })).toBeNull();
  await tab('Cardápio');
  expect(app.getPathname()).toBe('/cardapio');
  expect(screen.getByText('grupo:Vinhos')).toBeTruthy();
});

it('fechar o carrinho indo ao Cardápio: sai do Início; de outro grupo, continua nele', async () => {
  const toMenu = async () => {
    await act(async () => fireEvent.press(screen.getByRole('button', { name: /^Carrinho/ })));
    await settle();
    expect(app.getPathname()).toBe('/revisar');
    await act(async () => {
      closeOrder('/cardapio');
      await jest.advanceTimersByTimeAsync(1_000);
    });
    await settle();
    expect(app.getPathname()).toBe('/cardapio');
    expect(screen.getByRole('tab', { name: 'Cardápio' })).toBeSelected();
  };
  await open(READY);
  await go('/inicio');
  await toMenu();
  await act(async () => fireEvent.press(screen.getByText('Escolher vinhos')));
  await settle();
  await toMenu();
  expect(screen.getByText('grupo:Vinhos')).toBeTruthy();
});
