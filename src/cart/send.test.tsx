import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ApiError, NetworkError } from '@/api/errors';

import { getLastSent, useSendOrder } from './send';
import { cart } from './store';

const mockLaunch = jest.fn();
const mockSaved: Record<string, string> = {};
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: { getItemSync: () => null, setItemSync: (k: string, v: string) => void (mockSaved[k] = v) },
}));
let mockKey = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `chave-${++mockKey}` }));
jest.mock('@/api/pdv', () => ({ launchOrder: (...a: unknown[]) => mockLaunch(...a) }));
jest.mock('@/data/queries', () => ({
  queryKeys: { order: (u: string) => ['order', u], tables: ['tables'], orders: () => ['orders'], catalog: ['catalog'] },
  useAuthed: () => ({ run: (fn: (auth: object) => unknown) => fn({}) }),
}));
jest.mock('@/table/table-provider', () => ({ useTable: () => ({ number: 10 }) }));

const ok = (status = 'printed') => ({ order: { uuid: 'u1' }, launchedItemUuids: [], production: { status, warnings: [] } });
const send = async () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = await renderHook(() => useSendOrder(), { wrapper });
  let r;
  await act(async () => void (r = await result.current()));
  client.clear();
  return r;
};
const keys = () => mockLaunch.mock.calls.map((c) => c[2]);

beforeEach(() => {
  mockLaunch.mockReset();
  mockKey = 0;
  cart.clear();
  cart.saveLine({ productId: 7, name: 'Coca', groupName: 'Bebidas', price: 6, qty: 2, note: '', answers: [], asks: false });
});

it('envia para a mesa do tablet, esvazia o pedido e guarda o que foi enviado', async () => {
  mockLaunch.mockResolvedValue(ok());
  expect(await send()).toEqual({ kind: 'sent' });
  expect(mockLaunch.mock.calls[0][1]).toMatchObject({ type: 'mesa', number: 10, items: [{ productId: 7, quantity: 2 }] });
  expect(cart.get()).toEqual({ lines: [], pending: null });
  expect(getLastSent()).toMatchObject({ printed: true, lines: [{ name: 'Coca', qty: 2 }] });
});

it('grava a chave no aparelho antes de o envio sair', async () => {
  mockLaunch.mockImplementation(async () => {
    expect(JSON.parse(mockSaved['cart.v1']).pending.key).toBe('chave-1');
    return ok();
  });
  expect(await send()).toEqual({ kind: 'sent' });
});

it('sem resposta trava o pedido, e tentar de novo repete a mesma chave', async () => {
  mockLaunch.mockRejectedValueOnce(new NetworkError('timeout')).mockResolvedValueOnce(ok());
  expect(await send()).toEqual({ kind: 'unknown' });
  expect(cart.saveLine({ ...cart.get().lines[0], id: undefined, note: 'x' })).toBe(false);
  expect(await send()).toEqual({ kind: 'sent' });
  expect(keys()).toEqual(['chave-1', 'chave-1']);
  expect(mockLaunch.mock.calls[1][1]).toBe(mockLaunch.mock.calls[0][1]);
});

it('recusado libera o pedido, e o próximo envio usa outra chave', async () => {
  mockLaunch.mockRejectedValueOnce(new ApiError(422, 'business', 'Produto inativo.')).mockResolvedValueOnce(ok());
  expect(await send()).toEqual({ kind: 'rejected', message: 'Produto inativo.' });
  expect(cart.get()).toMatchObject({ pending: null, lines: [{ name: 'Coca' }] });
  await send();
  expect(keys()).toEqual(['chave-1', 'chave-2']);
});

it('sessão que cai no envio mantém o pedido travado para repetir depois de entrar', async () => {
  mockLaunch.mockRejectedValueOnce(new ApiError(401, 'session_invalid', ''));
  expect(await send()).toEqual({ kind: 'signed-out' });
  expect(cart.get().pending?.key).toBe('chave-1');
});

it('gravou mas não imprimiu: conta como enviado, para ninguém pedir de novo', async () => {
  mockLaunch.mockResolvedValue(ok('failed'));
  expect(await send()).toEqual({ kind: 'sent' });
  expect(getLastSent()?.printed).toBe(false);
  expect(cart.get().lines).toEqual([]);
});
