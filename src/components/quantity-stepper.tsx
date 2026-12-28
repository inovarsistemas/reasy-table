import { View } from 'react-native';

import { spacing } from '@/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

/** − quantidade +. `label` completa o que o leitor de tela diz ("Aumentar quantidade", "Aumentar Bacon"). */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 999,
  size = 'lg',
  label = 'quantidade',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Button
        variant="secondary"
        size={size}
        icon="menos"
        accessibilityLabel={`Diminuir ${label}`}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
      />
      <ThemedText
        variant={size === 'lg' ? 'priceStrong' : 'total'}
        accessibilityLiveRegion="polite"
        style={{ minWidth: size === 'lg' ? 32 : 24, textAlign: 'center' }}
      >
        {value}
      </ThemedText>
      <Button
        variant="secondary"
        size={size}
        icon="adicionar"
        accessibilityLabel={`Aumentar ${label}`}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}
