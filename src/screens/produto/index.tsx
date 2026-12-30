import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

import type { ItemAnswer } from '@/api/types';
import { cart } from '@/cart/store';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { LoadState } from '@/components/load-state';
import { TopBar } from '@/components/order/top-bar';
import { Price, ProductBadges } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly, useProductQuery, useSuggestedProduct } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { answersPrice, normalizeAnswers, questionError } from '@/utils/answers';

import { AddBar, addToOrder, NoteField } from './parts';
import { QuestionCard } from './question-card';
import { offerSuggestion } from './suggestion';

/** Produto com perguntas: foto e preço à esquerda; perguntas, observação e quantidade à direita. */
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
  const scroll = useRef<KeyboardAwareScrollViewRef>(null);
  const questionY = useRef<Record<number, number>>({});
  // Nome, preço e perguntas de agora: se o cardápio mudar com a tela aberta, ela acompanha.
  const { name, price, originalPrice, groupName, questions = [] } = { ...product, ...catalog.data };
  const suggested = useSuggestedProduct(line || fromSuggestion ? null : catalog.data?.suggestedProductId);
  const observation = catalog.data?.observation?.trim();
  const answers = normalizeAnswers(questions, picked);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/cardapio'));
  const add = () => {
    const missing = questions.find((q) => questionError(q, answers));
    if (missing) {
      setShowErrors(true);
      scroll.current?.scrollTo({ y: Math.max(0, (questionY.current[missing.id] ?? 0) - spacing.x4), animated: true });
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      {/* Editando, o carrinho está logo atrás: voltar, em vez de abrir outro por cima. */}
      <TopBar onCart={line ? back : undefined}>
        <Button variant="ghostDark" icon="chevron-left" title="Voltar" onPress={back} />
        <ThemedText variant="bodySecondary" numberOfLines={1} style={{ flexShrink: 1, color: colors.onDarkSecondary }}>
          {groupName}
        </ThemedText>
      </TopBar>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 0, width: '40%', backgroundColor: colors.bgSurface }}
          contentContainerStyle={{ padding: spacing.x5, gap: spacing.x3 }}
        >
          <View>
            <ProductPhoto productId={product.id} iconSize={72} style={{ width: '100%', aspectRatio: 1.44 }} />
            <ProductBadges product={{ originalPrice, isNew: catalog.data?.isNew }} />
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
            ref={scroll}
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
              questions.map((q) => (
                <View key={q.id} onLayout={(e) => void (questionY.current[q.id] = e.nativeEvent.layout.y)}>
                  <QuestionCard
                    question={q}
                    answers={answers}
                    onChange={setPicked}
                    error={showErrors ? questionError(q, answers) : null}
                  />
                </View>
              ))
            )}
            {menuOnly ? null : (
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
            <AddBar
              qty={qty}
              onChange={setQty}
              unit={price + answersPrice(answers)}
              title={line ? 'Salvar' : 'Adicionar'}
              // Sem as perguntas não dá para saber se falta responder algo.
              disabled={catalog.data === undefined}
              onAdd={add}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
