import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import type { ItemAnswer } from '@/api/types';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { LoadState } from '@/components/load-state';
import { ThemedText } from '@/components/themed-text';
import { useProductQuery } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { answersPrice, normalizeAnswers } from '@/utils/answers';
import { brl } from '@/utils/format';

import { NoteField, QuantityTotal } from './parts';
import { QuestionCard } from './question-card';

/** Produto com perguntas: foto e preço à esquerda; perguntas, observação, quantidade e total à direita. */
export function Produto({ product }: { product: { id: number; name: string; price: number; groupName: string } }) {
  const { colors } = useTheme();
  const catalog = useProductQuery(product);
  const [picked, setPicked] = useState<ItemAnswer[]>([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  // Nome, preço e perguntas de agora: se o cardápio mudar com a tela aberta, ela acompanha.
  const { name, price, groupName, questions = [] } = { ...product, ...catalog.data };
  const answers = normalizeAnswers(questions, picked);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <View
        style={{
          height: 64,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: spacing.xl,
          paddingRight: spacing.x4,
          backgroundColor: colors.bgSurface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderDefault,
        }}
      >
        <Button
          variant="ghost"
          icon="chevron-left"
          title="Voltar"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/cardapio'))}
        />
        <ThemedText variant="bodySecondary">{groupName}</ThemedText>
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 0, width: '40%', backgroundColor: colors.bgSurface }}
          contentContainerStyle={{ padding: spacing.x5, gap: spacing.x3 }}
        >
          <ProductPhoto productId={product.id} iconSize={72} style={{ width: '100%', aspectRatio: 1.44 }} />
          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="pageTitle" accessibilityRole="header">
              {name}
            </ThemedText>
            <ThemedText variant="productPrice">{brl(price)}</ThemedText>
          </View>
        </ScrollView>
        <View style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: colors.borderDefault }}>
          <KeyboardAwareScrollView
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
              questions.map((q) => <QuestionCard key={q.id} question={q} answers={answers} onChange={setPicked} />)
            )}
            <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3 }}>
              <NoteField value={note} onChange={setNote} />
            </Card>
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
            <QuantityTotal qty={qty} onChange={setQty} unit={price + answersPrice(answers)} />
          </View>
        </View>
      </View>
    </View>
  );
}
