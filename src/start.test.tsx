/** Abre o app com o layout raiz de verdade, trocando só o estado da conexão, da sessão e da mesa. */
import { router } from 'expo-router';
import { act, renderRouter, type RenderRouterResult } from 'expo-router/testing-library';
import { Text } from 'react-native';

import CardapioLayout from './app/(cardapio)/_layout';
import RootLayout from './app/_layout';

type State = { connection: string; session: string; table: string };
let mockState: State;
const mockListeners = new Set<() => void>();

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => undefined }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: ({ children }: { children: React.ReactNode }) => children,
}));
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
    '(cardapio)/inicio': page('inicio'),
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
