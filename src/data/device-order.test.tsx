import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getDeviceOrder } from '@/api/pdv';

import { ORDER_CHECK_MS, useDeviceOrderQuery } from './queries';

jest.mock('@/api/pdv', () => ({ getDeviceOrder: jest.fn(async () => ({ tableNumber: 5, order: null })) }));
jest.mock('@/connection/connection-provider', () => ({
  useConnection: () => ({
    pairing: { host: 'pdv', port: 1, deviceToken: 't' },
    retry: jest.fn(),
    handleAuthError: jest.fn(),
    syncTable: jest.fn(),
  }),
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('busca ao abrir, repete enquanto está aberta e para ao fechar', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const pass = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  const { unmount } = await renderHook(() => useDeviceOrderQuery(null, true), { wrapper });
  await pass(100);
  expect(getDeviceOrder).toHaveBeenCalledTimes(1);
  await pass(ORDER_CHECK_MS);
  expect(getDeviceOrder).toHaveBeenCalledTimes(2);
  await unmount();
  await pass(ORDER_CHECK_MS * 3);
  expect(getDeviceOrder).toHaveBeenCalledTimes(2);
});
