import { View } from 'react-native';

import { LIMITS } from '@/api/types';
import { QuantityStepper } from '@/components/quantity-stepper';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';
import { brl } from '@/utils/format';

export function NoteField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextField
      label="Observação"
      optional
      value={value}
      onChangeText={onChange}
      placeholder="Ex.: sem gelo, alergia a amendoim"
      maxLength={LIMITS.noteMax}
      autoCapitalize="sentences"
      returnKeyType="done"
      clearable
    />
  );
}

/** Quantidade e total do item. O botão de adicionar entra aqui com o "Meu pedido" (etapa 3 do plano). */
export function QuantityTotal({ qty, onChange, unit }: { qty: number; onChange: (v: number) => void; unit: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x3 }}>
      <QuantityStepper value={qty} onChange={onChange} max={LIMITS.quantityMax} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.lg }}>
        <ThemedText variant="bodySecondary">Total</ThemedText>
        <ThemedText variant="productPrice" accessibilityLiveRegion="polite">
          {brl(unit * qty)}
        </ThemedText>
      </View>
    </View>
  );
}
