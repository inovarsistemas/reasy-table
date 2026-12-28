/** Regras das perguntas do produto (ponto da carne, adicionais…), sem React. O PDV confere tudo de novo no envio. */
import type { CatalogQuestion, ItemAnswer } from '@/api/types';

const units = (answers: ItemAnswer[]) => answers.reduce((n, a) => n + a.quantity, 0);
const ofQuestion = (answers: ItemAnswer[], questionId: number) => answers.filter((a) => a.questionId === questionId);

export const isSingleChoice = (q: CatalogQuestion) => q.max === 1;

export function answerQty(answers: ItemAnswer[], questionId: number, answerId: number) {
  return answers.find((a) => a.questionId === questionId && a.answerId === answerId)?.quantity ?? 0;
}

/** Até quantas unidades esta resposta pode ter agora, pelo limite dela e pelo que sobra na pergunta. */
export function answerMax(q: CatalogQuestion, answers: ItemAnswer[], answerId: number) {
  const own = q.answers.find((a) => a.id === answerId)?.maxQuantity ?? 0;
  if (isSingleChoice(q)) return Math.min(1, own);
  const others = units(ofQuestion(answers, q.id)) - answerQty(answers, q.id, answerId);
  return Math.max(0, Math.min(own, q.max - others));
}

/** Muda a quantidade de uma resposta (0 tira). Na escolha única, troca a que estava marcada. */
export function setAnswer(q: CatalogQuestion, answers: ItemAnswer[], answerId: number, quantity: number): ItemAnswer[] {
  const option = q.answers.find((a) => a.id === answerId);
  if (!option) return answers;
  const qty = Math.min(quantity, answerMax(q, answers, answerId));
  const rest = answers.filter((a) => a.questionId !== q.id || (!isSingleChoice(q) && a.answerId !== answerId));
  if (qty <= 0) return rest;
  return [
    ...rest,
    { questionId: q.id, question: q.description, answerId, description: option.description, quantity: qty, price: option.price },
  ];
}

/** O que falta responder, pronto para mostrar, ou null se está certo. O mínimo da opcional só vale se algo foi escolhido. */
export function questionError(q: CatalogQuestion, answers: ItemAnswer[]): string | null {
  const count = units(ofQuestion(answers, q.id));
  if (count === 0 && !q.required) return null;
  const min = Math.max(1, q.min);
  if (count >= min) return null;
  return min === 1 ? 'Escolha uma opção' : `Escolha pelo menos ${min}`;
}

/** Regra da pergunta em uma linha, ex. "Obrigatória · escolha 1". */
export function questionHint(q: CatalogQuestion) {
  const kind = q.required ? 'Obrigatória' : 'Opcional';
  const min = Math.max(1, q.min);
  if (q.max === min) return `${kind} · escolha ${q.max}`;
  return min > 1 ? `${kind} · de ${min} a ${q.max}` : `${kind} · até ${q.max}`;
}

/**
 * Acerta as respostas pelas perguntas atuais: tira o que não existe mais, atualiza nome e preço e põe na ordem
 * de exibição (assim, as mesmas escolhas em outra ordem são o mesmo item).
 */
export function normalizeAnswers(questions: CatalogQuestion[], answers: ItemAnswer[]): ItemAnswer[] {
  let out: ItemAnswer[] = [];
  for (const q of questions) {
    for (const option of q.answers) {
      const qty = answerQty(answers, q.id, option.id);
      // Escolha única: fica a primeira.
      if (qty > 0 && !(isSingleChoice(q) && ofQuestion(out, q.id).length)) out = setAnswer(q, out, option.id, qty);
    }
  }
  return out;
}

export function answersKey(answers: ItemAnswer[] | undefined) {
  return (answers ?? [])
    .map((a) => `${a.questionId}:${a.answerId}:${a.quantity}`)
    .sort()
    .join('|');
}

/** Quanto as respostas somam em cada unidade do item. */
export function answersPrice(answers: ItemAnswer[] | undefined) {
  return (answers ?? []).reduce((n, a) => n + a.price * a.quantity, 0);
}
