/** Regras do pedido em montagem, sem React nem armazenamento (testáveis à parte). */
import { LIMITS, type CatalogProduct, type ItemAnswer, type LaunchItem, type LaunchRequest } from '@/api/types';
import { answersKey, answersPrice } from '@/utils/answers';

export type Line = {
  id: string;
  productId: number;
  name: string;
  groupName: string;
  /** Preço do produto, sem os adicionais (ver unitPrice). */
  price: number;
  qty: number;
  /** Até 140 caracteres; sai impressa na cozinha. */
  note: string;
  answers: ItemAnswer[];
  /** O produto tem perguntas: editar abre a tela dele, e não a janela. */
  asks: boolean;
};

/**
 * Envio sem resposta confirmada. Repetir com a mesma chave e o mesmo corpo não duplica no PDV; por isso o pedido
 * fica travado (sem mudar itens) até o PDV aceitar ou recusar.
 */
export type Pending = { key: string; body: LaunchRequest };
export type Cart = { lines: Line[]; pending: Pending | null };
export type LineInput = Omit<Line, 'id'> & { id?: string };

export const emptyCart: Cart = { lines: [], pending: null };

let seq = 0;
const newLineId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

const sameItem = (a: Line, b: Line) =>
  a.productId === b.productId && a.note === b.note && answersKey(a.answers) === answersKey(b.answers);

/** Junta linhas iguais (produto, observação e respostas): fica a primeira, com a soma das quantidades. */
function mergeDuplicates(lines: Line[]): Line[] {
  const out: Line[] = [];
  for (const line of lines) {
    const i = out.findIndex((l) => sameItem(l, line));
    if (i < 0) out.push(line);
    else out[i] = { ...out[i], qty: Math.min(LIMITS.quantityMax, out[i].qty + line.qty) };
  }
  return out;
}

/** Com id de um item que existe, substitui. Sem id, um item igual soma na linha que já existe; senão vai para o fim. */
export function saveLine(cart: Cart, line: LineInput, makeId = newLineId): Cart {
  if (cart.pending) return cart;
  const lines = cart.lines.some((l) => l.id === line.id)
    ? cart.lines.map((l) => (l.id === line.id ? { ...line, id: l.id } : l))
    : [...cart.lines, { ...line, id: makeId() }];
  return { ...cart, lines: mergeDuplicates(lines) };
}

export function setQty(cart: Cart, id: string, qty: number): Cart {
  if (cart.pending || qty < 1 || qty > LIMITS.quantityMax) return cart;
  return { ...cart, lines: cart.lines.map((l) => (l.id === id ? { ...l, qty } : l)) };
}

export function removeLine(cart: Cart, id: string): Cart {
  return cart.pending ? cart : { ...cart, lines: cart.lines.filter((l) => l.id !== id) };
}

/** Atualiza o preço do produto e dos adicionais com o do cardápio de agora. Sem mudança, devolve o mesmo carrinho. */
export function reprice(cart: Cart, product: CatalogProduct): Cart {
  if (cart.pending) return cart;
  const options = new Map((product.questions ?? []).flatMap((q) => q.answers.map((a) => [`${q.id}:${a.id}`, a.price])));
  let changed = false;
  const lines = cart.lines.map((l) => {
    if (l.productId !== product.id) return l;
    const answers = l.answers.map((a) => ({ ...a, price: options.get(`${a.questionId}:${a.answerId}`) ?? a.price }));
    if (l.price === product.price && answersPrice(answers) === answersPrice(l.answers)) return l;
    changed = true;
    return { ...l, price: product.price, answers };
  });
  return changed ? { ...cart, lines } : cart;
}

/** O envio pendente, se houver (repete igual); senão, um novo com os itens de agora. */
export function startSend(cart: Cart, makeKey: () => string): Cart & { pending: Pending } {
  if (cart.pending) return { ...cart, pending: cart.pending };
  return { ...cart, pending: { key: makeKey(), body: { items: cart.lines.map(toLaunchItem) } } };
}

/**
 * Separa o que entrou no pedido do que não entrou (`notLaunched`). O formato dos itens não está no guia: o productId
 * acha a linha; com o mesmo produto em mais de uma, a observação e as respostas desempatam. Sem certeza de qual é,
 * a linha conta como enviada (`unclear`): devolver ao pedido um item que entrou faria o cliente pedir em dobro.
 */
export function splitLaunched(lines: Line[], notLaunched: unknown[]) {
  const missing = new Map<string, number>();
  let unclear = false;
  for (const entry of notLaunched) {
    const item = isObject(entry) ? entry : {};
    const same = lines.filter((l) => l.productId === item.productId && !missing.has(l.id));
    const exact = same.filter(
      (l) =>
        l.note === (item.note ?? '') &&
        answersKey(l.answers) === answersKey(Array.isArray(item.answers) ? (item.answers.filter(isObject) as ItemAnswer[]) : []),
    );
    const line = same.length === 1 ? same[0] : exact.length === 1 ? exact[0] : null;
    if (!line) unclear = true;
    else missing.set(line.id, Math.min(line.qty, Number(item.quantity) > 0 ? Number(item.quantity) : line.qty));
  }
  const withQty = (qty: (l: Line) => number) => lines.map((l) => ({ ...l, qty: qty(l) })).filter((l) => l.qty > 0);
  return {
    sent: withQty((l) => l.qty - (missing.get(l.id) ?? 0)),
    kept: withQty((l) => missing.get(l.id) ?? 0),
    unclear,
  };
}

/** Preço de uma unidade com os adicionais. */
export const unitPrice = (l: Pick<Line, 'price' | 'answers'>) => l.price + answersPrice(l.answers);
export const lineTotal = (l: Line) => unitPrice(l) * l.qty;
export const cartCount = (lines: Line[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartTotal = (lines: Line[]) => lines.reduce((n, l) => n + lineTotal(l), 0);

function toLaunchItem(l: Line): LaunchItem {
  return {
    productId: l.productId,
    quantity: l.qty,
    note: l.note || undefined,
    answers: l.answers.length
      ? l.answers.map(({ questionId, answerId, quantity }) => ({ questionId, answerId, quantity }))
      : undefined,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function isAnswer(v: unknown): v is ItemAnswer {
  return (
    isObject(v) &&
    Number.isInteger(v.questionId) &&
    typeof v.question === 'string' &&
    Number.isInteger(v.answerId) &&
    typeof v.description === 'string' &&
    Number.isInteger(v.quantity) &&
    (v.quantity as number) > 0 &&
    typeof v.price === 'number'
  );
}

function isLine(v: unknown): v is Line {
  return (
    isObject(v) &&
    typeof v.id === 'string' &&
    Number.isInteger(v.productId) &&
    typeof v.name === 'string' &&
    typeof v.groupName === 'string' &&
    typeof v.price === 'number' &&
    Number.isInteger(v.qty) &&
    (v.qty as number) > 0 &&
    typeof v.note === 'string' &&
    typeof v.asks === 'boolean' &&
    Array.isArray(v.answers) &&
    v.answers.every(isAnswer)
  );
}

function isPending(v: unknown): v is Pending {
  return isObject(v) && typeof v.key === 'string' && isObject(v.body) && Array.isArray(v.body.items);
}

/** Lê o que está salvo. O que for inválido some, sem travar o app. */
export function parseCart(raw: string | null): Cart {
  if (!raw) return emptyCart;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isObject(v)) return emptyCart;
    const lines = Array.isArray(v.lines) ? v.lines.filter(isLine) : [];
    return { lines, pending: lines.length && isPending(v.pending) ? v.pending : null };
  } catch {
    return emptyCart;
  }
}
