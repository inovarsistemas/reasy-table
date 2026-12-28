/** Abre o app com o layout raiz de verdade, trocando só o estado da conexão, da sessão e da mesa. */
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, type RenderRouterResult } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AbasLayout from './app/(cardapio)/(abas)/_layout';
import CardapioRoute from './app/(cardapio)/(abas)/cardapio';
import CardapioLayout from './app/(cardapio)/_layout';
import RootLayout from './app/_layout';
import { cart } from './cart/store';
import { openProduct } from './screens/produto/open';

type State = { connection: string; session: string; table: string };
let mockState: State;
const mockListeners = new Set<() => void>();

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('@/data/queries', () => ({ useProductQuery: () => ({ data: undefined }) }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => undefined }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: ({ children }: { children: React.ReactNode }) => children,
  KeyboardAvoidingView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/screens/cardapio', () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Cardapio: ({ group, onPick }: { group: string; onPick: (g: string) => void }) => (
      <>
        <T>{`grupo:${group}`}</T>
        <T onPress={() => onPick('Vinhos')}>Escolher vinhos</T>
        <T onPress={() => onPick('')}>Escolher todos</T>
      </>
    ),
  };
});
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
jest.mock('@/session/realtime', () => ({ Realtime: () => null }));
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
  useConnection: () => mockUse((s) => ({ status: s.connection })),
}));
jest.mock('@/session/session-provider', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => mockUse((s) => ({ status: s.session })),
}));
jest.mock('@/table/table-provider', () => ({
  TableProvider: ({ children }: { children: React.ReactNode }) => children,
  useTable: () => mockUse((s) => ({ status: s.table })),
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
    '(cardapio)/(abas)/inicio': page('inicio'),
    '(cardapio)/(abas)/cardapio': CardapioRoute,
    '(cardapio)/produto/[codigo]': page('produto'),
    '(cardapio)/revisar': page('revisar'),
    '(cardapio)/enviado': page('enviado'),
    entrar: page('entrar'),
    'trocar-pdv': page('trocar'),
    'escolher-mesa': page('mesa'),
    ajustes: page('ajustes'),
    'food-desligado': page('desligado'),
    'pdv-nao-encontrado': page('nao encontrado'),
    'pareamento/index': page('parear'),
    'pareamento/manual': page('manual'),
  });
  await settle();
  await set(state);
};
const READY: State = { connection: 'online', session: 'signed-in', table: 'set' };

it('instala: pareia, entra, escolhe a mesa e cai no descanso', async () => {
  await open({ connection: 'unpaired', session: 'signed-out', table: 'unset' });
  expect(app.getPathname()).toBe('/pareamento');
  await set({ connection: 'online' });
  expect(app.getPathname()).toBe('/entrar');
  await set({ session: 'signed-in' });
  expect(app.getPathname()).toBe('/escolher-mesa');
  await set({ table: 'set' });
  expect(app.getPathname()).toBe('/');
});

it('abre já instalado no descanso', async () => {
  await open({ connection: 'loading', session: 'loading', table: 'loading' });
  await set({ session: 'signed-in' });
  await set({ table: 'set' });
  await set({ connection: 'online' });
  expect(app.getPathname()).toBe('/');
});

it('abre com o PDV fora do ar e vai para o descanso quando ele volta', async () => {
  await open({ ...READY, connection: 'loading' });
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

it('a sessão cai no cardápio: pede para entrar e volta para o descanso', async () => {
  await open(READY);
  await go('/inicio');
  await set({ session: 'signed-out' });
  expect(app.getPathname()).toBe('/entrar');
  await set({ session: 'signed-in' });
  expect(app.getPathname()).toBe('/');
});

it('sai pelos ajustes: vai para a entrada, não fica nos ajustes', async () => {
  await open(READY);
  await go('/ajustes');
  await set({ session: 'signed-out' });
  expect(app.getPathname()).toBe('/entrar');
});

it('desconecta do PDV pelos ajustes: volta para o pareamento', async () => {
  await open(READY);
  await go('/ajustes');
  await set({ connection: 'unpaired', session: 'signed-out', table: 'unset' });
  expect(app.getPathname()).toBe('/pareamento');
});

it('sem mesa não abre os ajustes', async () => {
  await open({ ...READY, table: 'unset' });
  await go('/ajustes');
  expect(app.getPathname()).toBe('/escolher-mesa');
});

const tab = async (name: string) => {
  await act(async () => fireEvent.press(screen.getByRole('tab', { name })));
  await settle();
};
const back = async () => {
  await act(async () => router.back());
  await settle();
};
const burger = { id: 7, name: 'Burger', price: 30, groupName: 'Burgers' };
const question = { id: 1, description: 'Ponto', required: true, min: 1, max: 1, answers: [] };

it('o produto com perguntas abre por cima do cardápio; voltar e o menu lateral fecham sem empilhar', async () => {
  await open(READY);
  await go('/inicio');
  await tab('Cardápio');
  expect(app.getPathname()).toBe('/cardapio');
  await act(async () => openProduct({ ...burger, questions: [question] }));
  await settle();
  expect(app.getPathname()).toBe('/produto/7');
  await back();
  expect(app.getPathname()).toBe('/cardapio');
  await act(async () => openProduct({ ...burger, questions: [question] }));
  await settle();
  await tab('Início');
  expect(app.getPathname()).toBe('/inicio');
  await tab('Cardápio');
  expect(app.getPathname()).toBe('/cardapio');
});

it('o produto sem perguntas abre numa janela, que fecha sozinha se a sessão cai', async () => {
  await open(READY);
  await go('/inicio');
  await act(async () => openProduct({ ...burger, questions: [] }));
  expect(app.getPathname()).toBe('/inicio');
  expect(screen.getByText('Burger')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Fechar' })));
  expect(screen.queryByText('Burger')).toBeNull();
  await act(async () => openProduct({ ...burger, questions: [] }));
  await set({ session: 'signed-out' });
  await set({ session: 'signed-in' });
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

it('adiciona pela janela, revisa e, depois de enviado, volta ao início', async () => {
  const press = async (name: RegExp) => {
    await act(async () => fireEvent.press(screen.getByRole('button', { name })));
    await settle();
  };
  await open(READY);
  await go('/inicio');
  await act(async () => openProduct({ ...burger, questions: [] }));
  await press(/^Aumentar quantidade/);
  await press(/^Adicionar/);
  expect(cart.get().lines).toMatchObject([{ productId: 7, qty: 2 }]);
  await press(/^Revisar e pedir/);
  expect(app.getPathname()).toBe('/revisar');
  await act(async () => router.replace('/enviado'));
  await settle();
  await act(async () => router.dismissTo('/inicio'));
  await settle();
  expect(app.getPathname()).toBe('/inicio');
});

it('parear com outro PDV apaga o pedido em montagem', async () => {
  await open(READY);
  await act(async () => {
    cart.saveLine({ productId: 7, name: 'Burger', groupName: 'B', price: 30, qty: 1, note: '', answers: [], asks: false });
  });
  await set({ connection: 'unpaired', session: 'signed-out', table: 'unset' });
  expect(cart.get().lines).toEqual([]);
});
