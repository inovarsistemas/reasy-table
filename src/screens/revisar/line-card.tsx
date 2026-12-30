import { useEffect } from 'react';
import { View } from 'react-native';

import { lineTotal, type Line } from '@/cart/logic';
import { cart } from '@/cart/store';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { dialog } from '@/components/dialog';
import { LineDetails } from '@/components/order/details';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { useProductQuery } from '@/data/queries';
import { editLine } from '@/screens/produto/open';
import { spacing } from '@/theme';
import { brl } from '@/utils/format';

const PHOTO = 88;

export function LineCard({ line, locked }: { line: Line; locked: boolean }) {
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
    <Card style={{ flexDirection: 'row', gap: spacing.x3, padding: spacing.x3 }}>
      <ProductPhoto productId={line.productId} iconSize={28} style={{ width: PHOTO, height: PHOTO }} />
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
          <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, marginLeft: -spacing.md }}>
            <Button
              variant="ghost"
              size="sm"
              icon="editar"
              title="Editar"
              accessibilityLabel={`Editar ${line.name}`}
              onPress={() => editLine(line)}
              style={{ paddingHorizontal: spacing.md }}
            />
            <Button
              variant="danger"
              size="sm"
              icon="excluir"
              title="Remover"
              accessibilityLabel={`Remover ${line.name} do pedido`}
              onPress={remove}
              style={{ paddingHorizontal: spacing.md }}
            />
          </View>
        )}
      </View>
      <View style={{ alignItems: 'flex-end', gap: spacing.xl }}>
        <ThemedText variant="total">{brl(lineTotal(line))}</ThemedText>
        {locked ? (
          <ThemedText variant="caption">Quantidade: {line.qty}</ThemedText>
        ) : (
          <QuantityStepper size="md" value={line.qty} onChange={(n) => cart.setQty(line.id, n)} label={line.name} />
        )}
      </View>
    </Card>
  );
}
