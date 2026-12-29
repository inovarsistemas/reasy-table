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
  queryKeys: { deviceOrder: (c: number | null) => ['device-order', c], catalog: ['catalog'], deviceMode: ['device-mode'] },
  useAuthed: () => ({ run: (fn: (auth: object) => unknown) => fn({}) }),
}));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ tableNumber: 10 }) }));

const ok = (notLaunched?: unknown[]) => ({ order: { uuid: 'u1' }, notLaunched });
const send = async (comanda: number | null = null) => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = await renderHook(() => useSendOrder(), { wrapper });
  let r;
  await act(async () => void (r = await result.current(comanda)));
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
  expect(mockLaunch.mock.calls[0][1]).toEqual({ items: [{ productId: 7, quantity: 2 }] });
  expect(cart.get()).toEqual({ lines: [], pending: null });
  expect(getLastSent()).toMatchObject({ kept: [], unclear: false, lines: [{ name: 'Coca', qty: 2 }] });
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
  expect(await send()).toEqual({ kind: 'rejected', reason: 'other' });
  expect(cart.get()).toMatchObject({ pending: null, lines: [{ name: 'Coca' }] });
  await send();
  expect(keys()).toEqual(['chave-1', 'chave-2']);
});

it('aparelho revogado no envio', async () => {
  mockLaunch.mockRejectedValueOnce(new ApiError(401, 'device_invalid', ''));
  expect(await send()).toEqual({ kind: 'unpaired' });
});

it('o que não entrou continua no pedido, livre para mudar; o resto conta como enviado', async () => {
  cart.saveLine({ productId: 8, name: 'Suco', groupName: 'Bebidas', price: 9, qty: 1, note: '', answers: [], asks: false });
  mockLaunch.mockResolvedValue(ok([{ productId: 8, quantity: 1 }]));
  expect(await send()).toEqual({ kind: 'sent' });
  expect(getLastSent()).toMatchObject({ lines: [{ name: 'Coca' }], kept: [{ name: 'Suco' }] });
  expect(cart.get()).toMatchObject({ pending: null, lines: [{ name: 'Suco', qty: 1 }] });
  // Reenviar o que faltou: chave nova, porque a mesma devolveria a mesma resposta sem imprimir.
  mockLaunch.mockResolvedValue(ok([]));
  await send();
  expect(keys()).toEqual(['chave-1', 'chave-2']);
  expect(mockLaunch.mock.calls[1][1]).toEqual({ items: [{ productId: 8, quantity: 1 }] });
});

it('nada entrou: é recusa, e o pedido continua inteiro', async () => {
  mockLaunch.mockResolvedValue(ok([{ productId: 7, quantity: 2 }]));
  expect(await send()).toEqual({ kind: 'rejected', reason: 'other' });
  expect(cart.get()).toMatchObject({ pending: null, lines: [{ name: 'Coca', qty: 2 }] });
});

it('com comanda: vai para ela, e tentar de novo repete a mesma mesmo sem ler outra', async () => {
  mockLaunch.mockRejectedValueOnce(new NetworkError('timeout')).mockResolvedValueOnce(ok());
  expect(await send(12)).toEqual({ kind: 'unknown' });
  expect(JSON.parse(mockSaved['cart.v1']).pending.body.comandaNumber).toBe(12);
  expect(await send(null)).toEqual({ kind: 'sent' });
  expect(mockLaunch.mock.calls.map((c) => c[1].comandaNumber)).toEqual([12, 12]);
  expect(getLastSent()).toMatchObject({ comanda: 12 });
});

it('comanda em outra mesa libera o pedido para ler outra', async () => {
  mockLaunch.mockRejectedValueOnce(new ApiError(422, 'business', 'Esta comanda está em outra mesa. Chame o garçom.'));
  expect(await send(99)).toEqual({ kind: 'rejected', reason: 'comanda' });
  expect(cart.get().pending).toBeNull();
});
