import { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import type { ItemAnswer } from '@/api/types';
import { Button } from '@/components/button';
import { ProductPhoto } from '@/components/catalog-photo';
import { LoadState } from '@/components/load-state';
import { usePhotoPan } from '@/components/photo-pan';
import { NewBadge, Price } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly, useProductQuery, useSuggestedProduct } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';
import { answersPrice, normalizeAnswers, questionError } from '@/utils/answers';
import { brl } from '@/utils/format';

import { closeProduct, type OpenProduct } from './open';
import { AddBar, addToOrder, NoteField, QuantityPicker } from './parts';
import { QuestionOptions, QuestionTitle } from './question';
import { Steps } from './steps';
import { confirmAdded } from './suggestion';

/** Igual em todos os passos, para a janela não mudar de tamanho. Só encolhe se não couber (teclado aberto). */
const HEIGHT = 680;
/** Largura da quantidade e da observação, no meio do último passo. */
const LAST_WIDTH = 520;
/** Tempo para ver a resposta marcada antes de ir para o próximo passo. */
const ADVANCE_MS = 250;

/**
 * O produto numa janela por cima do cardápio: ele à esquerda e, à direita, uma pergunta por passo. O último passo é a
 * quantidade com a observação; sem perguntas, fica só ele. No modo só cardápio não há o que responder: as perguntas
 * aparecem todas. É uma View, e não um Modal, para o teclado empurrar a janela.
 */
export function Produto({ product, line, suggested: fromSuggestion, asks }: OpenProduct) {
  const { colors, shadows } = useTheme();
  usePhotoPan(true);
  const menuOnly = useMenuOnly();
  const catalog = useProductQuery(product);
  const [picked, setPicked] = useState<ItemAnswer[]>(line?.answers ?? []);
  const [qty, setQty] = useState(line?.qty ?? 1);
  const [note, setNote] = useState(line?.note ?? '');
  const [showErrors, setShowErrors] = useState(false);
  const [openStep, setStep] = useState(0);
  // Nome, preço e perguntas de agora: se o cardápio mudar com a janela aberta, ela acompanha.
  const now = { ...product, ...catalog.data };
  const { name, price, originalPrice, groupName, questions = [] } = now;
  // Tem perguntas e elas ainda não chegaram: não dá para saber se falta responder algo.
  const waiting = !!asks && catalog.data === undefined;
  const suggested = useSuggestedProduct(line || fromSuggestion ? null : now.suggestedProductId);
  const observation = now.observation?.trim();
  const answers = normalizeAnswers(questions, picked);
  const unit = price + answersPrice(answers);

  // O cardápio pode mudar com a janela aberta e ficar com menos perguntas.
  const step = Math.min(openStep, questions.length);
  const question = menuOnly ? undefined : questions[step];
  const goTo = (i: number) => {
    setShowErrors(false);
    setStep(i);
  };
  // Escolha única: responder já leva ao próximo passo. Mudar de passo ou fechar antes disso cancela.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), [step]);
  const advance = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => goTo(step + 1), ADVANCE_MS);
  };
  const next = () => (question && questionError(question, answers) ? setShowErrors(true) : goTo(step + 1));

  const missing = questions.findIndex((q) => questionError(q, answers));
  const add = () => {
    // Só acontece se o cardápio mudou no caminho: os passos já conferem cada pergunta.
    if (missing >= 0) {
      setStep(missing);
      setShowErrors(true);
      return;
    }
    const ok = addToOrder({
      id: line?.id,
      productId: product.id,
      name,
      groupName,
      price,
      qty,
      note: note.trim(),
      answers,
      asks: questions.length > 0,
    });
    if (!ok) return;
    closeProduct();
    if (!line) void confirmAdded(name, suggested);
  };

  // O voltar do Android desfaz um passo; no primeiro, fecha.
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) {
        setShowErrors(false);
        setStep(step - 1);
      } else closeProduct();
      return true;
    });
    return () => back.remove();
  }, [step]);

  const previous =
    step > 0 ? <Button size="lg" variant="secondary" icon="chevron-left" title="Anterior" onPress={() => goTo(step - 1)} /> : null;
  return (
    // Tocar fora não fecha: um toque sem querer perderia as respostas.
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}>
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.x3 }}
      >
        <View style={{ width: '100%', maxWidth: 1140, height: HEIGHT, flexShrink: 1, flexDirection: 'row', gap: spacing.xl }}>
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              overflow: 'hidden',
              backgroundColor: colors.bgPage,
              borderRadius: radius.lg,
              borderCurve: 'continuous',
              boxShadow: shadows.raised,
            }}
          >
            <ScrollView
              style={{ flexGrow: 0, flexShrink: 0, width: '32%', backgroundColor: colors.bgSurface }}
              contentContainerStyle={{ padding: spacing.x4, gap: spacing.x3 }}
            >
              <View>
                <ProductPhoto productId={product.id} iconSize={64} pan style={{ width: '100%', aspectRatio: 1.3 }} />
                <NewBadge isNew={now.isNew} />
              </View>
              <View style={{ gap: spacing.sm }}>
                <ThemedText variant="dialogTitle" accessibilityRole="header">
                  {name}
                </ThemedText>
                <Price variant="productPrice" oldVariant="body" value={price} old={originalPrice} />
              </View>
              {observation ? <ThemedText variant="bodySecondary">{observation}</ThemedText> : null}
            </ScrollView>
            <View style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: colors.borderDefault }}>
              {waiting ? (
                <View style={{ flex: 1, padding: spacing.x4 }}>
                  <LoadState
                    label="Carregando opções…"
                    message="As opções não carregaram."
                    error={catalog.error}
                    retrying={catalog.isFetching}
                    onRetry={() => void catalog.refetch()}
                  />
                </View>
              ) : (
                <>
                  {/* Fora da rolagem: a pergunta continua à vista com muitas opções. */}
                  {menuOnly || !questions.length ? null : (
                    <View style={{ paddingHorizontal: spacing.x4, paddingTop: spacing.x4, paddingBottom: spacing.xl }}>
                      <Steps
                        titles={[...questions.map((q) => q.description), 'Quantidade e observação']}
                        step={step}
                        reach={missing < 0 ? questions.length : missing}
                        onStep={goTo}
                      />
                      {question ? (
                        <QuestionTitle question={question} error={showErrors ? questionError(question, answers) : null} />
                      ) : null}
                    </View>
                  )}
                  <ScrollView
                    // Cada passo começa do topo.
                    key={step}
                    keyboardShouldPersistTaps="handled"
                    style={{ flex: 1 }}
                    contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.x4, paddingBottom: spacing.x4, gap: spacing.x3 }}
                  >
                    {menuOnly ? (
                      questions.map((q) => (
                        <View key={q.id} style={{ paddingTop: spacing.x4, gap: spacing.xl }}>
                          <QuestionTitle question={q} />
                          <QuestionOptions question={q} answers={answers} onChange={setPicked} />
                        </View>
                      ))
                    ) : question ? (
                      <QuestionOptions question={question} answers={answers} onChange={setPicked} onChosen={advance} />
                    ) : (
                      // No meio do espaço que sobra, na altura e na largura.
                      <View
                        style={{
                          flex: 1,
                          justifyContent: 'center',
                          alignSelf: 'center',
                          width: '100%',
                          maxWidth: LAST_WIDTH,
                          paddingTop: questions.length ? 0 : spacing.x4,
                          gap: spacing.x4,
                        }}
                      >
                        <ThemedText variant="dialogTitle" accessibilityRole="header" style={{ textAlign: 'center' }}>
                          Quantidade
                        </ThemedText>
                        <QuantityPicker value={qty} onChange={setQty} />
                        <NoteField value={note} onChange={setNote} />
                      </View>
                    )}
                  </ScrollView>
                </>
              )}
              <View
                style={{
                  paddingHorizontal: spacing.x4,
                  paddingVertical: spacing.xxl,
                  backgroundColor: colors.bgSurface,
                  borderTopWidth: 1,
                  borderTopColor: colors.borderDefault,
                }}
              >
                {question ? (
                  <View style={{ flexDirection: 'row', gap: spacing.x3 }}>
                    {previous}
                    <Button size="lg" title="Avançar" trailing={brl(unit * qty)} onPress={next} style={{ flex: 1 }} />
                  </View>
                ) : (
                  <AddBar
                    leading={previous}
                    total={unit * qty}
                    title={line ? 'Salvar' : 'Adicionar'}
                    disabled={waiting}
                    onAdd={add}
                  />
                )}
              </View>
            </View>
          </View>
          <Button
            variant="surface"
            icon="fechar"
            accessibilityLabel="Fechar"
            onPress={closeProduct}
            style={{ borderRadius: radius.full }}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
