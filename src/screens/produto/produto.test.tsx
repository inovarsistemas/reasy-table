import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import type { CatalogProduct } from '@/api/types';
import { cart } from '@/cart/store';
import { current, settle } from '@/components/dialog/store';

import { Produto } from '.';
import { closeProduct, openProduct, useProductDialog, type OpenProduct } from './open';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));

const mockMenu = jest.fn();
const mockDrawer = jest.fn();
jest.mock('expo-router', () => ({ router: { dismissTo: (to: string) => mockMenu(to) } }));
jest.mock('@/components/order/drawer', () => ({ openDrawer: (to: string) => mockDrawer(to) }));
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
/** Abre a janela como o cardápio faz. */
const open = async (props: Partial<OpenProduct> = {}) => {
  openProduct(product);
  return render(<Produto product={product} {...props} />);
};
let shown: { current: OpenProduct | null };
const closed = () => shown.current === null;
/** Responde o primeiro passo, de escolha única, que vai sozinho para o segundo. */
const answerFirst = async () => {
  await press('radio', 'Ao ponto');
  await screen.findByText('Passo 2 de 3');
};

/** A pergunta depois que o item entra: o que diz e, com `value`, a resposta. */
const asked = () => current()?.options.message;
const answer = (value: string | null) => act(async () => settle(current()!.id, value));

beforeEach(async () => {
  while (current()) settle(current()!.id, null);
  mockMenu.mockClear();
  mockDrawer.mockClear();
  cart.clear();
  closeProduct();
  shown = (await renderHook(useProductDialog)).result;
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

it('soma os adicionais e multiplica pela quantidade, que fica no último passo', async () => {
  await render(<Produto product={product} />);
  await answerFirst();
  await press('button', 'Aumentar Bacon');
  await press('checkbox', /^Ovo/);
  expect(screen.getByText('R$ 38,00')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Aumentar quantidade' })).toBeNull();
  await press('button', 'Avançar');
  expect(screen.getByRole('button', { name: 'Diminuir quantidade' })).toBeDisabled();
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
  const view = await render(<Produto product={product} asks />);
  expect(screen.getByText('Carregando opções…')).toBeTruthy();
  mockCatalog = { data: { ...product, price: 32, questions: [] } };
  await view.rerender(<Produto product={product} asks />);
  expect(screen.getAllByText('R$ 32,00')).toHaveLength(2);
});

it('sem perguntas: a mesma janela, sem passos', async () => {
  mockCatalog = {};
  await open();
  expect(screen.queryByText(/^Passo/)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(/^Observação/), 'sem gelo');
  await press('button', 'Aumentar quantidade');
  await press('button', /^Adicionar/);
  expect(cart.get().lines).toMatchObject([{ productId: 7, qty: 2, note: 'sem gelo', asks: false, answers: [] }]);
  expect(closed()).toBe(true);
});

it('uma pergunta por passo: não avança sem a obrigatória; no fim, vai para o pedido com os adicionais e a observação', async () => {
  await open();
  expect(screen.getByText('Passo 1 de 3')).toBeTruthy();
  expect(screen.queryByText('Adicionais')).toBeNull();
  expect(screen.queryByRole('button', { name: /^Adicionar/ })).toBeNull();
  expect(screen.getByRole('button', { name: 'Passo 2: Adicionais' })).toBeDisabled();
  await press('button', 'Avançar');
  expect(screen.getByText('Escolha uma opção')).toBeTruthy();
  await answerFirst();
  expect(screen.getByText('Passo 2 de 3')).toBeTruthy();
  expect(screen.queryByText('Ponto da carne')).toBeNull();
  await press('button', 'Anterior');
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).toBeChecked();
  await press('button', 'Passo 2: Adicionais');
  await press('button', 'Aumentar Bacon');
  await press('button', 'Avançar');
  await fireEvent.changeText(screen.getByLabelText(/^Observação/), 'sem sal');
  await press('button', /^Adicionar/);
  expect(cart.get().lines).toMatchObject([
    { productId: 7, price: 30, qty: 1, note: 'sem sal', asks: true, answers: [{ answerId: 10 }, { answerId: 20 }] },
  ]);
  expect(closed()).toBe(true);
  expect(asked()).toMatch(/^Burger\. Quer continuar/);
});

it('editar abre com as escolhas do item e salva nele', async () => {
  cart.saveLine({
    productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 2, note: 'sem sal', asks: true,
    answers: [{ questionId: 1, question: 'Ponto da carne', answerId: 10, description: 'Ao ponto', quantity: 1, price: 0 }],
  });
  await open({ line: cart.get().lines[0] });
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).toBeChecked();
  await press('radio', 'Bem passada');
  await screen.findByText('Passo 2 de 3');
  await press('button', 'Avançar');
  await press('button', 'Aumentar quantidade');
  await press('button', /^Salvar/);
  expect(cart.get().lines).toMatchObject([{ qty: 3, note: 'sem sal', answers: [{ answerId: 11 }] }]);
  expect(current()).toBeUndefined();
});

it('loja que não aceita pedido pelo tablet: só o cardápio', async () => {
  mockMenuOnly = true;
  await render(<Produto product={product} />);
  mockMenuOnly = false;
  expect(screen.getByText('Burger')).toBeTruthy();
  expect(screen.getByText('Para pedir, chame o garçom.')).toBeTruthy();
  for (const question of ['Ponto da carne', 'Adicionais']) expect(screen.getByText(question)).toBeTruthy();
  for (const name of [/^Adicionar/, 'Avançar']) expect(screen.queryByRole('button', { name })).toBeNull();
});

it('depois de adicionar, pergunta: continuar volta ao cardápio, enviar abre o carrinho, fechar não sai do lugar', async () => {
  mockCatalog = {};
  const add = async () => {
    const view = await open();
    await press('button', /^Adicionar/);
    await view.unmount();
  };
  await add();
  await answer(null);
  expect(mockMenu).not.toHaveBeenCalled();
  expect(mockDrawer).not.toHaveBeenCalled();
  await add();
  await answer('menu');
  expect(mockMenu.mock.calls).toEqual([['/cardapio']]);
  await add();
  await answer('cart');
  expect(mockDrawer.mock.calls).toEqual([['/revisar']]);
});

describe('sugestão', () => {
  const fries = { id: 9, name: 'Batata', price: 12, groupName: 'Porções', questions: [] };
  const add = async (props = {}) => {
    await open(props);
    await answerFirst();
    await press('button', 'Avançar');
    await press('button', /^Adicionar/);
  };
  beforeEach(() => {
    mockSuggested = fries;
    mockCatalog.data = { ...mockCatalog.data!, suggestedProductId: 9 };
  });

  it('aceita, entra como item comum; recusada, não entra nada', async () => {
    await add();
    expect(current()?.options.title).toBe('Você gostaria de Batata para acompanhar?');
    await act(async () => settle(current()!.id, 'confirm'));
    expect(cart.get().lines).toMatchObject([{ productId: 7 }, { productId: 9, qty: 1, price: 12 }]);
    expect(asked()).toMatch(/^Burger e Batata\. /);
    await answer(null);
    cart.clear();
    await screen.unmount();
    await add();
    await act(async () => settle(current()!.id, 'cancel'));
    expect(cart.get().lines).toMatchObject([{ productId: 7 }]);
    expect(asked()).toMatch(/^Burger\. /);
  });

  it('com perguntas, abre a janela dela, que não oferece outra', async () => {
    mockSuggested = { ...fries, questions: mockCatalog.data!.questions };
    await add();
    await act(async () => settle(current()!.id, 'confirm'));
    expect(shown.current).toMatchObject({ product: { id: 9 }, suggested: true, asks: true });
    expect(cart.get().lines).toHaveLength(1);
    expect(current()).toBeUndefined();
    await screen.unmount();
    await add({ suggested: true });
    expect(asked()).toMatch(/^Burger\. Quer continuar/);
  });
});
