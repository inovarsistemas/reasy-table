import { useEffect } from 'react';
import { Pressable, View } from 'react-native';

import { lineTotal, type Line } from '@/cart/logic';
import { cart } from '@/cart/store';
import { Button } from '@/components/button';
import { ProductPhoto } from '@/components/catalog-photo';
import { dialog } from '@/components/dialog';
import { LineDetails } from '@/components/order/details';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { useProductQuery } from '@/data/queries';
import { editLine } from '@/screens/produto/open';
import { spacing, useTheme } from '@/theme';
import { brl } from '@/utils/format';

/** Larguras divididas com o cabeçalho da lista. */
export const COLUMNS = { remove: 44, photoWidth: 124, photoHeight: 88, qty: 132, subtotal: 112 };

export function LineRow({ line, locked }: { line: Line; locked: boolean }) {
  const { colors } = useTheme();
  // O preço pode ter mudado no PDV desde que o item entrou: o cliente revisa o valor de agora.
  const { data: product } = useProductQuery({ id: line.productId, name: line.name });
  useEffect(() => {
    if (product) cart.reprice(product);
  }, [product]);

  const observation = product?.observation?.trim();

  const remove = async () => {
    const ok = await dialog.confirm({
      title: 'Remover item do pedido?',
      message: `${line.name} sai do pedido. Os outros itens continuam.`,
      confirmLabel: 'Remover',
      icon: 'excluir',
      destructive: true,
    });
    if (ok) cart.removeLine(line.id);
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xl,
        paddingVertical: spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderDefault,
      }}
    >
      <View style={{ width: COLUMNS.remove }}>
        {locked ? null : (
          <Button variant="ghost" icon="fechar" iconSize={20} accessibilityLabel={`Remover ${line.name} do pedido`} onPress={remove} />
        )}
      </View>
      <Pressable
        // Atalho para o botão Editar, que já é lido pelo leitor de tela.
        accessible={false}
        disabled={locked}
        onPress={() => editLine(line)}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <ProductPhoto
          productId={line.productId}
          iconSize={28}
          style={{ width: COLUMNS.photoWidth, height: COLUMNS.photoHeight }}
        />
      </Pressable>
      <View style={{ flex: 1 }}>
        <ThemedText variant="total">{line.name}</ThemedText>
        {/* A do cadastro do produto. A que o cliente escreveu sai em LineDetails, como "Obs.:". */}
        {observation ? (
          <ThemedText variant="bodySecondary" numberOfLines={2} style={{ marginBottom: spacing.xs }}>
            {observation}
          </ThemedText>
        ) : null}
        <LineDetails line={line} />
        {locked ? null : (
          <Button
            variant="ghost"
            size="sm"
            icon="editar"
            title="Editar"
            accessibilityLabel={`Editar ${line.name}`}
            onPress={() => editLine(line)}
            style={{ alignSelf: 'flex-start', paddingHorizontal: spacing.md, marginLeft: -spacing.md }}
          />
        )}
      </View>
      <View style={{ width: COLUMNS.qty, alignItems: 'center' }}>
        {locked ? (
          <ThemedText variant="total" accessibilityLabel={`Quantidade: ${line.qty}`}>
            {line.qty}
          </ThemedText>
        ) : (
          <QuantityStepper size="md" value={line.qty} onChange={(n) => cart.setQty(line.id, n)} label={line.name} />
        )}
      </View>
      <ThemedText variant="total" style={{ width: COLUMNS.subtotal, textAlign: 'right' }}>
        {brl(lineTotal(line))}
      </ThemedText>
    </View>
  );
}
