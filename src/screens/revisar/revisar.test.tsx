import { fireEvent, render, screen } from '@testing-library/react-native';

import { cart } from '@/cart/store';
import { dialog } from '@/components/dialog';

import { Revisar } from './index';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, usePathname: () => '/revisar', useFocusEffect: () => undefined }));
jest.mock('@/cart/send', () => ({ useSendOrder: () => jest.fn() }));
jest.mock('@/comanda/scanner', () => ({ ComandaScanner: () => null }));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
jest.mock('@/components/dialog', () => ({ dialog: { confirm: jest.fn(), alert: jest.fn() } }));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ status: 'online', tableNumber: 5 }) }));
jest.mock('@/data/queries', () => ({ useProductQuery: () => ({}), useDeviceModeQuery: () => ({ refetch: jest.fn() }) }));

const confirm = jest.mocked(dialog.confirm);
const button = (name: string) => screen.queryByRole('button', { name });

beforeEach(() => {
  cart.clear();
  cart.saveLine({ productId: 7, name: 'Burger', groupName: 'B', price: 30, qty: 2, note: '', answers: [], asks: false });
});

it('limpa o carrinho só depois de confirmar', async () => {
  await render(<Revisar />);
  confirm.mockResolvedValueOnce(false);
  await fireEvent.press(button('Limpar carrinho')!);
  expect(cart.get().lines).toHaveLength(1);
  confirm.mockResolvedValueOnce(true);
  await fireEvent.press(button('Limpar carrinho')!);
  expect(await screen.findByText('Seu carrinho está vazio')).toBeTruthy();
  expect(cart.get().lines).toEqual([]);
  expect(button('Limpar carrinho')).toBeNull();
});

it('com um envio a confirmar, não deixa limpar, remover nem editar', async () => {
  cart.startSend(null);
  await render(<Revisar />);
  expect(button('Tentar de novo')).toBeTruthy();
  for (const name of ['Limpar carrinho', 'Remover Burger do pedido', 'Editar Burger']) expect(button(name)).toBeNull();
});
