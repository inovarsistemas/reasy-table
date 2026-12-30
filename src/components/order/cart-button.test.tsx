import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { cart } from '@/cart/store';

import { CartButton } from './cart-button';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() }, usePathname: () => '/inicio', useFocusEffect: () => undefined }));

const item = { productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 2, note: '', answers: [], asks: false };
const hidden = { includeHiddenElements: true };

beforeEach(() => cart.clear());

test('mostra quantos itens há e abre o pedido', async () => {
  cart.saveLine(item);
  await render(<CartButton />);
  expect(screen.getByText('2', hidden)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /^Carrinho de compras, 2 itens, R\$\s60,00$/ }));
  expect(router.navigate).toHaveBeenCalledWith('/revisar');
});

test('vazio não mostra número; com envio a confirmar, avisa', async () => {
  const { rerender } = await render(<CartButton />);
  expect(screen.queryByText('0', hidden)).toBeNull();
  cart.saveLine(item);
  cart.startSend(null);
  await rerender(<CartButton />);
  expect(screen.getByText('!', hidden)).toBeTruthy();
  expect(screen.getByRole('button', { name: /envio não confirmado$/ })).toBeTruthy();
});
