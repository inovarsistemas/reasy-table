import type { CatalogQuestion } from '@/api/types';

import { answerMax, answersPrice, normalizeAnswers, questionError, questionHint, setAnswer } from './answers';

const ponto: CatalogQuestion = {
  id: 3, description: 'Ponto da carne', required: true, min: 1, max: 1,
  answers: [
    { id: 10, description: 'Ao ponto', price: 0, maxQuantity: 1 },
    { id: 11, description: 'Bem passado', price: 0, maxQuantity: 1 },
  ],
};
const extras: CatalogQuestion = {
  id: 2, description: 'Extras', required: false, min: 0, max: 3,
  answers: [
    { id: 20, description: 'Bacon', price: 6, maxQuantity: 2 },
    { id: 21, description: 'Queijo', price: 4, maxQuantity: 3 },
  ],
};

it('escolha única troca a resposta; tocar com 0 tira', () => {
  let a = setAnswer(ponto, [], 10, 1);
  a = setAnswer(ponto, a, 11, 1);
  expect(a.map((x) => x.answerId)).toEqual([11]);
  expect(setAnswer(ponto, a, 11, 0)).toEqual([]);
});

it('respeita o limite da resposta e o da pergunta, que contam unidades', () => {
  let a = setAnswer(extras, [], 20, 5);
  expect(a[0].quantity).toBe(2);
  expect(answerMax(extras, a, 21)).toBe(1);
  a = setAnswer(extras, a, 21, 3);
  expect(a.map((x) => x.quantity)).toEqual([2, 1]);
  expect(answersPrice(a)).toBe(16);
});

it('obrigatória precisa de resposta; na opcional o mínimo só vale se algo foi escolhido', () => {
  expect(questionError(ponto, [])).toBe('Escolha uma opção');
  expect(questionError(ponto, setAnswer(ponto, [], 10, 1))).toBeNull();
  const min2 = { ...extras, min: 2 };
  expect(questionError(min2, [])).toBeNull();
  expect(questionError(min2, setAnswer(min2, [], 20, 1))).toBe('Escolha pelo menos 2');
  expect(questionError(min2, setAnswer(min2, [], 20, 2))).toBeNull();
});

it('explica a regra da pergunta', () => {
  expect(questionHint(ponto)).toBe('Obrigatória · escolha 1');
  expect(questionHint(extras)).toBe('Opcional · até 3');
  expect(questionHint({ ...extras, min: 2 })).toBe('Opcional · de 2 a 3');
});

it('acerta as respostas quando as perguntas mudam no PDV', () => {
  const old = [...setAnswer(extras, [], 21, 1), ...setAnswer(extras, [], 20, 2), ...setAnswer(ponto, [], 10, 1)];
  const now = { ...extras, answers: [{ ...extras.answers[0], price: 7, maxQuantity: 1 }] };
  expect(normalizeAnswers([now], old)).toEqual([
    { questionId: 2, question: 'Extras', answerId: 20, description: 'Bacon', quantity: 1, price: 7 },
  ]);
});
