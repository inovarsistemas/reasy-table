import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useCatalogDay } from './catalog-day';

const products = jest.fn(async () => 'produtos');
const image = jest.fn(async () => 'foto');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 29, 23, 50) });
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

it('recarrega o catálogo quando o dia muda, e de novo pouco depois, sem baixar as fotos outra vez', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, staleTime: Infinity, retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const pass = (minutes: number) => act(async () => void (await jest.advanceTimersByTimeAsync(minutes * 60_000)));
  const { unmount } = await renderHook(
    () => {
      useCatalogDay();
      useQuery({ queryKey: ['catalog', 'products', '', ''], queryFn: products });
      useQuery({ queryKey: ['catalog', 'image', '1', 'produtos', 7], queryFn: image });
    },
    { wrapper },
  );
  await pass(8);
  expect(products).toHaveBeenCalledTimes(1);
  // Meia-noite com o PDV fora do ar: tenta de novo no minuto seguinte.
  products.mockRejectedValueOnce(new Error('sem rede'));
  await pass(3);
  expect(products).toHaveBeenCalledTimes(3);
  await pass(8);
  expect(products).toHaveBeenCalledTimes(3);
  // 00:10, para o PDV com o relógio atrasado.
  await pass(3);
  expect(products).toHaveBeenCalledTimes(4);
  expect(image).toHaveBeenCalledTimes(1);
  await unmount();
  client.clear();
});
