import { router } from 'expo-router';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { CatalogProduct } from '@/api/types';
import { cart } from '@/cart/store';
import { current, settle } from '@/components/dialog/store';

import { Produto } from '.';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));

jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), navigate: jest.fn(), push: jest.fn() } }));
jest.mock('@/waiter/call', () => ({ useWaiterCall: () => ({ calling: false, choose: jest.fn() }) }));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

let mockMenuOnly = false;
let mockSuggested: CatalogProduct;
let mockCatalog: { data?: CatalogProduct | null; error?: unknown };
jest.mock('@/data/settings', () => ({ useDeviceSettingsQuery: () => ({}), useDeviceImage: () => ({}) }));
jest.mock('@/data/queries', () => ({
  useMenuOnly: () => mockMenuOnly,
  useSuggestedProduct: (id: number | null | undefined) => (id === 9 ? mockSuggested : undefined),
  useProductQuery: () => ({ isFetching: false, refetch: jest.fn(), ...mockCatalog }),
}));

const product = { id: 7, name: 'Burger', price: 30, groupName: 'Burgers' };
const press = (role: 'button' | 'radio' | 'checkbox', name: RegExp | string) =>
  fireEvent.press(screen.getByRole(role, { name }));
/** Responde o primeiro passo e vai para o segundo, que é o último. */
const answerFirst = async () => {
  await press('radio', 'Ao ponto');
  await press('button', 'Continuar');
};

beforeEach(() => {
  cart.clear();
  jest.clearAllMocks();
  mockCatalog = {
    data: {
      ...product,
      questions: [
        {
          id: 1, description: 'Ponto da carne', required: true, min: 1, max: 1,
          answers: [
            { id: 10, description: 'Ao ponto', price: 0, maxQuantity: 1 },
            { id: 11, description: 'Bem passada', price: 0, maxQuantity: 1 },
          ],
        },
        {
          id: 2, description: 'Adicionais', required: false, min: 0, max: 3,
          answers: [
            { id: 20, description: 'Bacon', price: 5, maxQuantity: 2 },
            { id: 21, description: 'Ovo', price: 3, maxQuantity: 1 },
          ],
        },
      ],
    },
  };
});

it('mostra a observação do cadastro', async () => {
  mockCatalog.data = { ...mockCatalog.data!, observation: 'Pão brioche e queijo' };
  await render(<Produto product={product} />);
  expect(screen.getByText('Pão brioche e queijo')).toBeTruthy();
});

it('soma os adicionais e a quantidade no total', async () => {
  await render(<Produto product={product} />);
  await answerFirst();
  await press('button', 'Aumentar Bacon');
  await press('checkbox', /^Ovo/);
  expect(screen.getByText('R$ 38,00')).toBeTruthy();
  await press('button', 'Aumentar quantidade');
  expect(screen.getByText('R$ 76,00')).toBeTruthy();
});

it('escolha única obrigatória troca de resposta e não fica vazia', async () => {
  await render(<Produto product={product} />);
  await press('radio', 'Ao ponto');
  await press('radio', 'Bem passada');
  await press('radio', 'Bem passada');
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: 'Bem passada' })).toBeChecked();
});

it('respeita o limite da resposta e o da pergunta', async () => {
  await render(<Produto product={product} />);
  await answerFirst();
  await press('button', 'Aumentar Bacon');
  await press('button', 'Aumentar Bacon');
  expect(screen.getByRole('button', { name: 'Aumentar Bacon' })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: /^Ovo/ })).not.toBeDisabled();
});

it('usa o preço atual do cardápio e avisa enquanto as opções carregam', async () => {
  mockCatalog = {};
  const view = await render(<Produto product={product} />);
  expect(screen.getByText('Carregando opções…')).toBeTruthy();
  mockCatalog = { data: { ...product, price: 32, questions: [] } };
  await view.rerender(<Produto product={product} />);
  expect(screen.getAllByText('R$ 32,00')).toHaveLength(2);
});

it('uma pergunta por passo: não continua sem a obrigatória; respondidas, vai para o pedido com os adicionais', async () => {
  await render(<Produto product={product} />);
  expect(screen.getByText('Pergunta 1 de 2')).toBeTruthy();
  expect(screen.queryByText('Adicionais')).toBeNull();
  expect(screen.queryByRole('button', { name: /^Adicionar/ })).toBeNull();
  expect(screen.getByRole('button', { name: 'Pergunta 2: Adicionais' })).toBeDisabled();
  await press('button', 'Continuar');
  expect(screen.getByText('Escolha uma opção')).toBeTruthy();
  await answerFirst();
  expect(screen.getByText('Pergunta 2 de 2')).toBeTruthy();
  expect(screen.queryByText('Ponto da carne')).toBeNull();
  await press('button', 'Anterior');
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).toBeChecked();
  await press('button', 'Pergunta 2: Adicionais');
  await press('button', 'Aumentar Bacon');
  await press('button', /^Adicionar/);
  expect(cart.get().lines).toMatchObject([{ productId: 7, price: 30, qty: 1, asks: true, answers: [{ answerId: 10 }, { answerId: 20 }] }]);
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('editar abre com as escolhas do item e salva nele', async () => {
  cart.saveLine({
    productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 2, note: 'sem sal', asks: true,
    answers: [{ questionId: 1, question: 'Ponto da carne', answerId: 10, description: 'Ao ponto', quantity: 1, price: 0 }],
  });
  await render(<Produto product={product} lineId={cart.get().lines[0].id} />);
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).toBeChecked();
  await press('radio', 'Bem passada');
  await press('button', 'Continuar');
  await press('button', /^Salvar/);
  expect(cart.get().lines).toMatchObject([{ qty: 2, note: 'sem sal', answers: [{ answerId: 11 }] }]);
});

it('o botão do carrinho abre o painel; editando um item, volta para o carrinho que está atrás', async () => {
  const { unmount } = await render(<Produto product={product} />);
  await press('button', /^Carrinho/);
  expect(router.navigate).toHaveBeenCalledWith('/revisar');
  await unmount();
  jest.clearAllMocks();
  cart.saveLine({ productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 1, note: '', answers: [], asks: true });
  await render(<Produto product={product} lineId={cart.get().lines[0].id} />);
  await press('button', /^Carrinho/);
  expect(router.navigate).not.toHaveBeenCalled();
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('loja que não aceita pedido pelo tablet: só o cardápio', async () => {
  mockMenuOnly = true;
  await render(<Produto product={product} />);
  mockMenuOnly = false;
  expect(screen.getByText('Burger')).toBeTruthy();
  expect(screen.getByText('Para pedir, chame o garçom.')).toBeTruthy();
  for (const question of ['Ponto da carne', 'Adicionais']) expect(screen.getByText(question)).toBeTruthy();
  for (const name of [/^Adicionar/, /^Carrinho/, 'Minha conta', 'Chamar garçom']) expect(screen.queryByRole('button', { name })).toBeNull();
});

describe('sugestão', () => {
  const fries = { id: 9, name: 'Batata', price: 12, groupName: 'Porções', questions: [] };
  const add = async (props = {}) => {
    await render(<Produto product={product} {...props} />);
    await answerFirst();
    await press('button', /^Adicionar/);
  };
  beforeEach(() => {
    mockSuggested = fries;
    mockCatalog.data = { ...mockCatalog.data!, suggestedProductId: 9 };
  });

  it('aceita, entra como item comum; recusada, não entra nada', async () => {
    await add();
    expect(current()?.options.title).toBe('Que tal adicionar também?');
    await act(async () => settle(current()!.id, 'confirm'));
    expect(cart.get().lines).toMatchObject([{ productId: 7 }, { productId: 9, qty: 1, price: 12 }]);
    cart.clear();
    await screen.unmount();
    await add();
    await act(async () => settle(current()!.id, 'cancel'));
    expect(cart.get().lines).toMatchObject([{ productId: 7 }]);
  });

  it('com perguntas, abre a tela dela, que não oferece outra', async () => {
    mockSuggested = { ...fries, questions: mockCatalog.data!.questions };
    await add();
    await act(async () => settle(current()!.id, 'confirm'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/produto/[codigo]', params: expect.objectContaining({ codigo: '9', sugerido: '1' }) });
    expect(cart.get().lines).toHaveLength(1);
    await screen.unmount();
    await add({ fromSuggestion: true });
    expect(current()).toBeUndefined();
  });
});
