import { View } from 'react-native';

import type { OrderItem } from '@/api/types';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { LineDetails } from '@/components/order/details';
import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';
import { brl, clock } from '@/utils/format';

const PHOTO = 88;

/** Um item já lançado: o cartão do carrinho, sem nada para mudar. */
export function ItemCard({ item }: { item: OrderItem }) {
  return (
    <Card style={{ flexDirection: 'row', gap: spacing.x3, padding: spacing.x3 }}>
      <ProductPhoto productId={item.productId} iconSize={28} style={{ width: PHOTO, height: PHOTO }} />
      <View style={{ flex: 1 }}>
        <ThemedText variant="total">{item.productName}</ThemedText>
        {item.launchedAt ? (
          <ThemedText variant="bodySecondary">Pedido às {clock(Date.parse(item.launchedAt))}</ThemedText>
        ) : null}
        <LineDetails line={{ answers: item.answers ?? [], note: item.note }} />
      </View>
      <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
        <ThemedText variant="total">{brl(item.total)}</ThemedText>
        <ThemedText variant="bodySecondary">Quantidade: {item.quantity}</ThemedText>
      </View>
    </Card>
  );
}
