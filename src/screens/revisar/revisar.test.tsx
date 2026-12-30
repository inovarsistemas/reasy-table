import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { cart } from '@/cart/store';
import { dialog } from '@/components/dialog';

import { Revisar } from './index';

const mockSend = jest.fn();
let mockMode = 'mesa';
let mockRead: (n: number) => void = () => {};
jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'chave' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, usePathname: () => '/revisar', useFocusEffect: () => undefined }));
jest.mock('@/cart/send', () => ({ useSendOrder: () => mockSend }));
jest.mock('@/comanda/scanner', () => ({
  ComandaScanner: ({ onRead }: { onRead: (n: number) => void }) => {
    mockRead = onRead;
    return null;
  },
}));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
jest.mock('@/components/dialog', () => ({ dialog: { confirm: jest.fn(), alert: jest.fn() } }));
const mockToast = jest.fn();
const mockClose = jest.fn();
jest.mock('@/components/toast', () => ({ toast: { success: (t: string) => mockToast(t) } }));
jest.mock('@/components/order/drawer', () => ({ closeOrder: (...to: string[]) => mockClose(...to), useOrderDrawerWidth: () => 1024 }));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ status: 'online', tableNumber: 5 }) }));
jest.mock('@/data/queries', () => ({ useProductQuery: () => ({}), useDeviceModeQuery: () => ({ refetch: async () => ({ data: mockMode }) }) }));

const confirm = jest.mocked(dialog.confirm);
const button = (name: string) => screen.queryByRole('button', { name });

beforeEach(() => {
  jest.clearAllMocks();
  mockSend.mockReset().mockResolvedValue({ kind: 'unknown' });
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

it('"Adicionar mais itens" leva ao cardápio', async () => {
  await render(<Revisar />);
  await fireEvent.press(button('Adicionar mais itens')!);
  expect(mockClose.mock.calls).toEqual([['/cardapio']]);
});

it('com um envio a confirmar, não deixa limpar, remover nem editar', async () => {
  cart.startSend(null);
  await render(<Revisar />);
  expect(button('Tentar de novo')).toBeTruthy();
  for (const name of ['Limpar carrinho', 'Remover Burger do pedido', 'Editar Burger']) expect(button(name)).toBeNull();
});

const submit = () => fireEvent.press(button('Enviar pedido')!);

it('mostra a resposta sem o "?" da pergunta', async () => {
  cart.clear();
  const answer = { questionId: 1, question: 'Qual o ponto? ', answerId: 2, description: 'Mal passada', quantity: 1, price: 0 };
  cart.saveLine({ productId: 7, name: 'Burger', groupName: 'B', price: 30, qty: 1, note: '', answers: [answer], asks: true });
  await render(<Revisar />);
  expect(screen.getByText('Qual o ponto: Mal passada')).toBeTruthy();
});

it('por mesa, envia direto', async () => {
  mockMode = 'mesa';
  await render(<Revisar />);
  await submit();
  expect(mockSend.mock.calls).toEqual([[null]]);
});

it('por comanda, envia assim que lê o número, sem perguntar', async () => {
  mockMode = 'comanda';
  await render(<Revisar />);
  await submit();
  expect(mockSend).not.toHaveBeenCalled();
  await act(async () => mockRead(13));
  expect(confirm).not.toHaveBeenCalled();
  expect(mockSend.mock.calls).toEqual([[13]]);
});

it('loja que deixou de aceitar pedido pelo tablet: avisa e não envia', async () => {
  mockMode = 'cardapio';
  await render(<Revisar />);
  await submit();
  expect(dialog.alert).toHaveBeenCalledWith(expect.objectContaining({ title: 'Pedidos pelo tablet desligados' }));
  expect(mockSend).not.toHaveBeenCalled();
});

it('enviado: avisa num toast e fecha o carrinho', async () => {
  mockMode = 'mesa';
  mockSend.mockResolvedValue({ kind: 'sent', kept: [], unclear: false });
  await render(<Revisar />);
  await submit();
  expect(mockToast).toHaveBeenCalledWith('Pedido enviado com sucesso');
  expect(mockClose).toHaveBeenCalledTimes(1);
  expect(dialog.alert).not.toHaveBeenCalled();
});

it('enviado em parte: não diz que deu certo, mostra o que faltou e deixa o carrinho aberto', async () => {
  mockMode = 'mesa';
  mockSend.mockResolvedValue({ kind: 'sent', kept: [{ qty: 2, name: 'Suco' }], unclear: false });
  await render(<Revisar />);
  await submit();
  expect(mockToast).not.toHaveBeenCalled();
  expect(mockClose).not.toHaveBeenCalled();
  expect(dialog.alert).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('2× Suco') }));
});
