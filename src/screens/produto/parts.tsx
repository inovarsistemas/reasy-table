import type { ReactNode } from 'react';
import { View } from 'react-native';

import { LIMITS } from '@/api/types';
import type { LineInput } from '@/cart/logic';
import { cart, useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly } from '@/data/queries';
import { controlHeight, radius, spacing, useTheme } from '@/theme';
import { brl } from '@/utils/format';

const round = { width: controlHeight.lg, borderRadius: radius.full };

/** Quantas unidades, em círculos: a quantidade em destaque entre o − e o +. */
export function QuantityPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.x5 }}>
      <Button
        variant="neutral"
        size="lg"
        icon="menos"
        accessibilityLabel="Diminuir quantidade"
        disabled={value <= 1}
        onPress={() => onChange(value - 1)}
        style={round}
      />
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: radius.full,
          backgroundColor: colors.action,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ThemedText variant="tileNumber" accessibilityLiveRegion="polite" style={{ color: colors.onAction }}>
          {value}
        </ThemedText>
      </View>
      <Button
        variant="neutral"
        size="lg"
        icon="adicionar"
        accessibilityLabel="Aumentar quantidade"
        disabled={value >= LIMITS.quantityMax}
        onPress={() => onChange(value + 1)}
        style={round}
      />
    </View>
  );
}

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

/** Põe no pedido. false: não coube, e o cliente já foi avisado. */
export function addToOrder(line: LineInput) {
  if (cart.saveLine(line)) return true;
  void dialog.alert({
    title: 'O pedido está cheio',
    message: `Cada envio leva até ${LIMITS.launchItemsMax} itens diferentes. Envie estes e depois peça mais.`,
    icon: 'alerta',
    tone: 'warning',
  });
  return false;
}

/** O botão que põe no pedido, com o total do item. */
export function AddBar({
  leading,
  total,
  title,
  disabled,
  onAdd,
}: {
  /** Botão antes dele, como o de voltar um passo. */
  leading?: ReactNode;
  total: number;
  title: string;
  disabled?: boolean;
  onAdd: () => void;
}) {
  const { locked } = useCart();
  if (useMenuOnly()) return <ThemedText variant="body">Para pedir, chame o garçom.</ThemedText>;
  return (
    <View style={{ gap: spacing.md }}>
      {locked ? (
        <ThemedText variant="caption">Antes de mudar o pedido, confirme o envio que ficou pendente no carrinho.</ThemedText>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3 }}>
        {leading}
        <Button
          size="lg"
          title={title}
          trailing={brl(total)}
          disabled={disabled || locked}
          onPress={onAdd}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}
