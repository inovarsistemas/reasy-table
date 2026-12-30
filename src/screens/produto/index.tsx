import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import type { ItemAnswer } from '@/api/types';
import { cart } from '@/cart/store';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { LoadState } from '@/components/load-state';
import { TopBar } from '@/components/order/top-bar';
import { NewBadge, Price } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly, useProductQuery, useSuggestedProduct } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { answersPrice, normalizeAnswers, questionError } from '@/utils/answers';
import { brl } from '@/utils/format';

import { AddBar, addToOrder, NoteField } from './parts';
import { QuestionCard } from './question-card';
import { Steps } from './steps';
import { offerSuggestion } from './suggestion';

/**
 * Produto com perguntas: foto e preço à esquerda; à direita, uma pergunta por passo. A observação e a quantidade ficam no
 * último. No modo só cardápio não há o que responder: as perguntas aparecem todas.
 */
export function Produto({
  product,
  lineId,
  fromSuggestion,
}: {
  product: { id: number; name: string; price: number; originalPrice?: number | null; groupName: string };
  /** Item do pedido em edição. */
  lineId?: string;
  /** Veio de uma sugestão: não oferece outra em seguida. */
  fromSuggestion?: boolean;
}) {
  const { colors } = useTheme();
  const [line] = useState(() => cart.get().lines.find((l) => l.id === lineId));
  const menuOnly = useMenuOnly();
  const catalog = useProductQuery(product);
  const [picked, setPicked] = useState<ItemAnswer[]>(line?.answers ?? []);
  const [qty, setQty] = useState(line?.qty ?? 1);
  const [note, setNote] = useState(line?.note ?? '');
  const [showErrors, setShowErrors] = useState(false);
  const [openStep, setStep] = useState(0);
  // Nome, preço e perguntas de agora: se o cardápio mudar com a tela aberta, ela acompanha.
  const { name, price, originalPrice, groupName, questions = [] } = { ...product, ...catalog.data };
  const suggested = useSuggestedProduct(line || fromSuggestion ? null : catalog.data?.suggestedProductId);
  const observation = catalog.data?.observation?.trim();
  const answers = normalizeAnswers(questions, picked);
  // O cardápio pode mudar com a tela aberta e ficar com menos perguntas.
  const step = Math.min(openStep, Math.max(0, questions.length - 1));
  const steps = !menuOnly && questions.length > 1;
  const last = !steps || step === questions.length - 1;
  const missing = questions.findIndex((q) => questionError(q, answers));
  const goTo = (i: number) => {
    setShowErrors(false);
    setStep(i);
  };
  const next = () => (questionError(questions[step], answers) ? setShowErrors(true) : goTo(step + 1));

  const back = () => (router.canGoBack() ? router.back() : router.replace('/cardapio'));
  const add = () => {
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
    back();
    if (!line) void offerSuggestion(suggested);
  };

  const unit = price + answersPrice(answers);
  const previous =
    steps && step > 0 ? (
      <Button size="lg" variant="secondary" icon="chevron-left" title="Anterior" onPress={() => goTo(step - 1)} />
    ) : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      {/* Editando, o carrinho está logo atrás: voltar, em vez de abrir outro por cima. */}
      <TopBar onCart={line ? back : undefined}>
        <Button variant="ghostDark" icon="chevron-left" title="Voltar" onPress={back} />
      </TopBar>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 0, width: '40%', backgroundColor: colors.bgSurface }}
          contentContainerStyle={{ padding: spacing.x5, gap: spacing.x3 }}
        >
          <View>
            <ProductPhoto productId={product.id} iconSize={72} style={{ width: '100%', aspectRatio: 1.44 }} />
            <NewBadge isNew={catalog.data?.isNew} />
          </View>
          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="pageTitle" accessibilityRole="header">
              {name}
            </ThemedText>
            <Price variant="productPrice" oldVariant="body" value={price} old={originalPrice} />
          </View>
          {observation ? <ThemedText variant="bodySecondary">{observation}</ThemedText> : null}
        </ScrollView>
        <View style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: colors.borderDefault }}>
          <KeyboardAwareScrollView
            // Cada passo começa do topo.
            key={step}
            bottomOffset={spacing.x5}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.x5, paddingVertical: spacing.x4, gap: spacing.xxl }}
          >
            {catalog.data === undefined ? (
              <LoadState
                label="Carregando opções…"
                message="As opções não carregaram."
                error={catalog.error}
                retrying={catalog.isFetching}
                onRetry={() => void catalog.refetch()}
              />
            ) : (
              <>
                {steps ? (
                  <Steps questions={questions} step={step} reach={missing < 0 ? questions.length - 1 : missing} onStep={goTo} />
                ) : null}
                {(steps ? [questions[step]] : questions).map((q) => (
                  <QuestionCard
                    key={q.id}
                    question={q}
                    answers={answers}
                    onChange={setPicked}
                    error={showErrors ? questionError(q, answers) : null}
                  />
                ))}
              </>
            )}
            {menuOnly || !last ? null : (
              <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3 }}>
                <NoteField value={note} onChange={setNote} />
              </Card>
            )}
          </KeyboardAwareScrollView>
          <View
            style={{
              paddingHorizontal: spacing.x5,
              paddingVertical: spacing.xxl,
              backgroundColor: colors.bgSurface,
              borderTopWidth: 1,
              borderTopColor: colors.borderDefault,
            }}
          >
            {last ? (
              <AddBar
                leading={previous}
                qty={qty}
                onChange={setQty}
                unit={unit}
                title={line ? 'Salvar' : 'Adicionar'}
                // Sem as perguntas não dá para saber se falta responder algo.
                disabled={catalog.data === undefined}
                onAdd={add}
              />
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.x3 }}>
                {previous}
                <Button size="lg" title="Continuar" trailing={brl(unit * qty)} onPress={next} style={{ flex: 1 }} />
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}
