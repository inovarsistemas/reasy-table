import type { ReactNode } from 'react';
import { View } from 'react-native';

import { LIMITS } from '@/api/types';
import type { LineInput } from '@/cart/logic';
import { cart, useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { QuantityStepper } from '@/components/quantity-stepper';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly } from '@/data/queries';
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

/** O botão que põe no pedido, com o total do item, e a quantidade antes dele. Sem `onChange`, não mostra a quantidade. */
export function AddBar({
  leading,
  qty,
  onChange,
  unit,
  title,
  disabled,
  onAdd,
}: {
  /** Botão antes da quantidade, como o de voltar um passo. */
  leading?: ReactNode;
  qty: number;
  onChange?: (v: number) => void;
  unit: number;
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
        {onChange ? <QuantityStepper value={qty} onChange={onChange} max={LIMITS.quantityMax} /> : null}
        <Button
          size="lg"
          title={title}
          trailing={brl(unit * qty)}
          disabled={disabled || locked}
          onPress={onAdd}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}
