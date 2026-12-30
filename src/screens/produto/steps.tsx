import { Pressable, View } from 'react-native';

import type { CatalogQuestion } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { controlHeight, radius, spacing, useTheme } from '@/theme';

/** Em que pergunta o cliente está. Tocar numa barra vai para ela, até `reach`: a primeira que ainda falta responder. */
export function Steps({
  questions,
  step,
  reach,
  onStep,
}: {
  questions: CatalogQuestion[];
  step: number;
  reach: number;
  onStep: (step: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <ThemedText variant="label" accessibilityLiveRegion="polite">
        Pergunta {step + 1} de {questions.length}
      </ThemedText>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {questions.map((q, i) => (
          <Pressable
            key={q.id}
            accessibilityRole="button"
            accessibilityLabel={`Pergunta ${i + 1}: ${q.description}`}
            accessibilityState={{ selected: i === step, disabled: i > reach }}
            disabled={i > reach}
            onPress={() => onStep(i)}
            style={{ flex: 1, height: controlHeight.sm, justifyContent: 'center' }}
          >
            <View style={{ height: 6, borderRadius: radius.full, backgroundColor: i <= step ? colors.action : colors.borderDefault }} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
