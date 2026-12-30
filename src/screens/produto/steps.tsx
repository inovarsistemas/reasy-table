import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { controlHeight, radius, spacing, useTheme } from '@/theme';

/** Em que passo o cliente está. Tocar numa barra vai para ele, até `reach`: o primeiro que ainda falta responder. */
export function Steps({
  titles,
  step,
  reach,
  onStep,
}: {
  titles: string[];
  step: number;
  reach: number;
  onStep: (step: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <ThemedText variant="label" accessibilityLiveRegion="polite">
        Passo {step + 1} de {titles.length}
      </ThemedText>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {titles.map((title, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`Passo ${i + 1}: ${title}`}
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
