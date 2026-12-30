import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { CatalogQuestion, ItemAnswer } from '@/api/types';
import { Icon } from '@/components/icon';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme';
import { answerMax, answerQty, isSingleChoice, questionHint, setAnswer } from '@/utils/answers';
import { brl } from '@/utils/format';

const MARK = 28;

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
      {checked ? <Icon name="confirmar" size={18} color={colors.onAction} /> : null}
    </View>
  );
}

/** A pergunta e a regra dela embaixo, que dá lugar ao que falta depois de tentar avançar. */
export function QuestionTitle({ question, error, trailing }: { question: CatalogQuestion; error?: string | null; trailing?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl }}>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <ThemedText variant="dialogTitle" accessibilityRole="header">
          {question.description}
        </ThemedText>
        <ThemedText
          variant="bodySecondary"
          accessibilityLiveRegion="polite"
          style={error ? { color: colors.danger700 } : undefined}
        >
          {error ?? questionHint(question)}
        </ThemedText>
      </View>
      {trailing}
    </View>
  );
}

/** As respostas de uma pergunta, cada uma num cartão da largura toda. */
export function QuestionOptions({
  question,
  answers,
  onChange,
}: {
  question: CatalogQuestion;
  answers: ItemAnswer[];
  onChange: (answers: ItemAnswer[]) => void;
}) {
  const { colors, shadows } = useTheme();
  const single = isSingleChoice(question);
  return (
    <View style={{ gap: spacing.lg }}>
      {question.answers.map((option) => {
        const qty = answerQty(answers, question.id, option.id);
        const max = answerMax(question, answers, option.id);
        const set = (n: number) => onChange(setAnswer(question, answers, option.id, n));
        const price = option.price > 0 ? `+ ${brl(option.price)}` : null;
        const checked = qty > 0;
        const card = {
          minHeight: 76,
          paddingHorizontal: spacing.x3,
          paddingVertical: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.x3,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          borderWidth: 1.5,
          borderColor: checked ? colors.action : colors.borderDefault,
          backgroundColor: checked ? colors.brand50 : colors.bgSurface,
          boxShadow: shadows.card,
        } as const;
        const text = (
          <>
            <ThemedText variant="body" style={{ flex: 1 }}>
              {option.description}
            </ThemedText>
            {price ? <ThemedText variant="price">{price}</ThemedText> : null}
          </>
        );
        if (!single && option.maxQuantity > 1) {
          return (
            <View key={option.id} style={card}>
              {text}
              <QuantityStepper size="md" min={0} max={max} value={qty} onChange={set} label={option.description} />
            </View>
          );
        }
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
            style={({ pressed }) => [card, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}
          >
            {text}
            <Mark checked={checked} single={single} />
          </Pressable>
        );
      })}
    </View>
  );
}
