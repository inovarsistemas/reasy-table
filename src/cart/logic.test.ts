import type { CatalogProduct, NotLaunchedItem } from '@/api/types';

import {
  cartCount,
  cartTotal,
  emptyCart,
  parseCart,
  removeLine,
  reprice,
  saveLine,
  setQty,
  splitLaunched,
  startSend,
  type LineInput,
} from './logic';

const line: LineInput = {
  productId: 7, name: 'Coca', groupName: 'Bebidas', price: 6.5, qty: 2, note: '', answers: [], asks: false,
};
const bacon = { questionId: 2, question: 'Extras', answerId: 20, description: 'Bacon', quantity: 2, price: 5 };
const burger: LineInput = { ...line, productId: 9, name: 'Burger', price: 30, qty: 1, answers: [bacon], asks: true };
let n = 0;
const id = () => `id${n++}`;
beforeEach(() => void (n = 0));

it('soma quantidade e total com os adicionais por unidade', () => {
  const cart = saveLine(saveLine(emptyCart, line, id), { ...burger, qty: 2 }, id);
  expect(cartCount(cart.lines)).toBe(4);
  expect(cartTotal(cart.lines)).toBe(13 + 80);
});

it('item igual soma na linha; outra observação ou resposta fica separada', () => {
  let cart = saveLine(emptyCart, line, id);
  cart = saveLine(cart, { ...line, qty: 3 }, id);
  cart = saveLine(cart, { ...line, note: 'sem gelo' }, id);
  cart = saveLine(cart, burger, id);
  cart = saveLine(cart, { ...burger, answers: [] }, id);
  expect(cart.lines.map((l) => l.qty)).toEqual([5, 2, 1, 1]);
});

it('edita sem mudar de lugar e junta se ficou igual a outro', () => {
  let cart = saveLine(saveLine(emptyCart, line, id), { ...line, note: 'sem gelo' }, id);
  cart = saveLine(cart, { ...line, id: 'id0', qty: 4 }, id);
  expect(cart.lines.map((l) => [l.id, l.qty])).toEqual([['id0', 4], ['id1', 2]]);
  cart = saveLine(cart, { ...line, id: 'id1', qty: 1, note: '' }, id);
  expect(cart.lines.map((l) => [l.id, l.qty])).toEqual([['id0', 5]]);
});

it('atualiza os preços com o cardápio de agora; sem mudança devolve o mesmo carrinho', () => {
  const cart = saveLine(emptyCart, burger, id);
  const product: CatalogProduct = {
    id: 9, name: 'Burger', price: 32, groupName: 'Burgers',
    questions: [
      { id: 2, description: 'Extras', required: false, min: 0, max: 3, answers: [{ id: 20, description: 'Bacon', price: 6, maxQuantity: 2 }] },
    ],
  };
  const next = reprice(cart, product);
  expect(cartTotal(next.lines)).toBe(44);
  expect(reprice(next, product)).toBe(next);
});

it('com envio a confirmar o pedido trava, e repetir usa a mesma chave e o mesmo corpo', () => {
  const cart = saveLine(emptyCart, burger, id);
  const sent = startSend(cart, null, () => 'chave-1');
  expect(sent.pending).toEqual({
    key: 'chave-1',
    body: {
      items: [{ productId: 9, quantity: 1, note: undefined, answers: [{ questionId: 2, answerId: 20, quantity: 2 }] }],
    },
  });
  expect(saveLine(sent, line, id)).toBe(sent);
  expect(setQty(sent, 'id0', 5)).toBe(sent);
  expect(removeLine(sent, 'id0')).toBe(sent);
  expect(startSend(sent, null, () => 'chave-2').pending).toBe(sent.pending);
});

it('lê o que foi salvo, com o envio a confirmar, e descarta o que for inválido', () => {
  const sent = startSend(saveLine(emptyCart, burger, id), null, () => 'chave-1');
  expect(parseCart(JSON.stringify(sent))).toEqual(JSON.parse(JSON.stringify(sent)));
  expect(parseCart('{quebrado')).toEqual(emptyCart);
  expect(parseCart('null')).toEqual(emptyCart);
  expect(parseCart(JSON.stringify({ lines: [{ id: 'x', qty: 0 }], pending: sent.pending }))).toEqual(emptyCart);
});

describe('itens que o PDV não lançou', () => {
  const { lines } = [line, burger, { ...burger, answers: [], note: 'sem sal' }].reduce((c, l) => saveLine(c, l), emptyCart);
  // Formato do PDV: as respostas vêm só com os códigos.
  const miss = (o: Partial<NotLaunchedItem>): NotLaunchedItem => ({ productId: 9, productName: 'Burger', quantity: 1, note: '', answers: [], ...o });
  const names = (ls: { name: string; qty: number }[]) => ls.map((l) => `${l.qty} ${l.name}`);

  it('acha pelo produto, com a quantidade que faltou', () => {
    const all = splitLaunched(lines, [miss({ productId: 7, quantity: 2 })]);
    expect([names(all.sent), names(all.kept), all.unclear]).toEqual([['1 Burger', '1 Burger'], ['2 Coca'], false]);
    const one = splitLaunched(lines, [miss({ productId: 7 })]);
    expect([names(one.sent)[0], names(one.kept)]).toEqual(['1 Coca', ['1 Coca']]);
  });

  it('mesmo produto em duas linhas: desempata pela observação e pelas respostas', () => {
    expect(splitLaunched(lines, [miss({ note: 'sem sal' })]).kept).toMatchObject([{ note: 'sem sal' }]);
    expect(splitLaunched(lines, [miss({ answers: [{ questionId: 2, answerId: 20, quantity: 2 }] })]).kept).toMatchObject([{ answers: [bacon] }]);
  });

  it('sem saber qual é, não devolve nada ao pedido e avisa', () => {
    for (const entry of [miss({}), miss({ productId: 99 })]) {
      expect(splitLaunched(lines, [entry])).toEqual({ sent: lines, kept: [], unclear: true });
    }
  });
});
