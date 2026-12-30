import { View } from 'react-native';

import type { Line } from '@/cart/logic';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme';
import { brl } from '@/utils/format';

/** "Qual o ponto?" vira "Qual o ponto": em seguida vem dois-pontos e a resposta. */
const topic = (question: string) => question.replace(/[\s?]+$/, '');

/** Respostas e observação de um item, com o valor dos adicionais por unidade. */
export function LineDetails({ line }: { line: Pick<Line, 'answers' | 'note'> }) {
  const { colors } = useTheme();
  if (!line.answers.length && !line.note) return null;
  return (
    <View
      style={{
        marginTop: spacing.xs,
        paddingLeft: spacing.lg,
        borderLeftWidth: 2,
        borderLeftColor: colors.borderDefault,
        gap: spacing.xxs,
      }}
    >
      {line.answers.map((a) => (
        <View key={`${a.questionId}:${a.answerId}`} style={{ flexDirection: 'row', gap: spacing.md }}>
          <ThemedText variant="caption" style={{ flex: 1 }}>
            {`${topic(a.question)}: ${a.quantity > 1 ? `${a.quantity}× ` : ''}${a.description}`}
          </ThemedText>
          {a.price > 0 ? <ThemedText variant="price">{`+ ${brl(a.price * a.quantity)}`}</ThemedText> : null}
        </View>
      ))}
      {line.note ? <ThemedText variant="caption">Obs.: {line.note}</ThemedText> : null}
    </View>
  );
}
