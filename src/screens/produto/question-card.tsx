import { Pressable, useWindowDimensions, View } from 'react-native';

import type { CatalogQuestion, ItemAnswer } from '@/api/types';
import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { controlHeight, radius, spacing, useTheme } from '@/theme';
import { answerMax, answerQty, isSingleChoice, questionHint, setAnswer } from '@/utils/answers';
import { brl } from '@/utils/format';

const MARK = 22;

/** Marcador da opção: redondo na escolha única, quadrado quando dá para marcar várias. */
function Mark({ checked, single }: { checked: boolean; single: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: MARK,
        height: MARK,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: single ? radius.full : radius.sm,
        borderWidth: 1.5,
        borderColor: checked ? colors.action : colors.borderStrong,
        backgroundColor: checked ? colors.action : 'transparent',
      }}
    >
      {checked ? <Icon name="confirmar" size={14} color={colors.onAction} /> : null}
    </View>
  );
}

/** Uma pergunta do produto, com as respostas em duas colunas (uma em tela estreita). */
export function QuestionCard({
  question,
  answers,
  onChange,
  error,
}: {
  question: CatalogQuestion;
  answers: ItemAnswer[];
  onChange: (answers: ItemAnswer[]) => void;
  /** O que falta, mostrado depois de tentar adicionar. */
  error?: string | null;
}) {
  const { colors } = useTheme();
  const single = isSingleChoice(question);
  const width = useWindowDimensions().width >= 1000 ? '50%' : '100%';
  return (
    <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3, gap: spacing.xl, ...(error && { borderColor: colors.danger500 }) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xl }}>
        <ThemedText variant="total" accessibilityRole="header" style={{ flex: 1 }}>
          {question.description}
        </ThemedText>
        <Badge
          tone={error ? 'danger' : question.required ? 'warning' : 'neutral'}
          label={error ?? questionHint(question)}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.md, rowGap: spacing.sm }}>
        {question.answers.map((option) => {
          const qty = answerQty(answers, question.id, option.id);
          const max = answerMax(question, answers, option.id);
          const set = (n: number) => onChange(setAnswer(question, answers, option.id, n));
          const price = option.price > 0 ? `+ ${brl(option.price)}` : null;
          const cell = {
            width,
            minHeight: controlHeight.md,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
          } as const;
          if (!single && option.maxQuantity > 1) {
            return (
              <View key={option.id} style={cell}>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="body">{option.description}</ThemedText>
                  {price ? <ThemedText variant="price">{price}</ThemedText> : null}
                </View>
                <QuantityStepper size="md" min={0} max={max} value={qty} onChange={set} label={option.description} />
              </View>
            );
          }
          const checked = qty > 0;
          const disabled = !checked && max === 0;
          return (
            <Pressable
              key={option.id}
              accessibilityRole={single ? 'radio' : 'checkbox'}
              accessibilityLabel={price ? `${option.description}, mais ${brl(option.price)}` : option.description}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              // A obrigatória de escolha única só troca de resposta; a opcional pode voltar a ficar vazia.
              onPress={() => set(checked && !(single && question.required) ? 0 : 1)}
              style={({ pressed }) => [cell, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}
            >
              <Mark checked={checked} single={single} />
              <ThemedText variant="body" style={{ flex: 1 }}>
                {option.description}
              </ThemedText>
              {price ? <ThemedText variant="price">{price}</ThemedText> : null}
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
