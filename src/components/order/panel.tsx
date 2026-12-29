import { router } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { lineTotal } from '@/cart/logic';
import { cart, useCart } from '@/cart/store';
import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { IconTile } from '@/components/icon-tile';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

import { setOrderCollapsed, useOrderCollapsed } from './collapsed';
import { LineDetails } from './details';

const PANEL_WIDTH = 340;
const RAIL_WIDTH = 88;

/** Largura que o "Meu pedido" ocupa ao lado do cardápio; 0 quando a tela é estreita e ele vira uma barra embaixo. */
export function useOrderPanelWidth() {
  const collapsed = useOrderCollapsed();
  if (useWindowDimensions().width < 1100) return 0;
  return collapsed ? RAIL_WIDTH : PANEL_WIDTH;
}

const review = () => router.navigate('/revisar');

/** "Meu pedido" ao lado do Início e do Cardápio: aberto, ou recolhido numa faixa. */
export function OrderPanel() {
  return useOrderCollapsed() ? <OrderRail /> : <OpenPanel />;
}

/** Recolhido: a faixa toda abre o painel, e a quantidade e o total continuam à vista. */
function OrderRail() {
  const { colors } = useTheme();
  const { count, total } = useCart();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir meu pedido, ${itemsLabel(count)}, ${brl(total)}`}
      accessibilityState={{ expanded: false }}
      onPress={() => setOrderCollapsed(false)}
      style={({ pressed }) => ({
        width: RAIL_WIDTH,
        alignItems: 'center',
        gap: spacing.x3,
        paddingTop: spacing.x5,
        paddingHorizontal: spacing.xs,
        backgroundColor: pressed ? colors.bgMuted : colors.bgSurface,
        borderLeftWidth: 1,
        borderLeftColor: colors.borderDefault,
      })}
    >
      <Icon name="chevron-left" size={18} color={colors.ink900} />
      <IconTile icon="carrinho" tone="brand" size={48} iconSize={22} />
      <View>
        <Badge tone="info" label={itemsLabel(count)} />
      </View>
      <ThemedText variant="qty" numberOfLines={1} adjustsFontSizeToFit>
        {brl(total)}
      </ThemedText>
    </Pressable>
  );
}

function OpenPanel() {
  const { colors } = useTheme();
  const { lines, count, total, locked } = useCart();
  return (
    <View
      style={{
        width: PANEL_WIDTH,
        backgroundColor: colors.bgSurface,
        borderLeftWidth: 1,
        borderLeftColor: colors.borderDefault,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
          paddingHorizontal: spacing.x4,
          paddingTop: spacing.x5,
          paddingBottom: spacing.xxl,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderDefault,
        }}
      >
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <ThemedText variant="dialogTitle" accessibilityRole="header">
              Meu pedido
            </ThemedText>
            <View>
              <Badge tone={locked ? 'warning' : 'info'} label={itemsLabel(count)} />
            </View>
          </View>
          <ThemedText variant="caption">
            {locked ? 'O envio ainda não foi confirmado' : 'Confira os itens antes de pedir'}
          </ThemedText>
        </View>
        {locked ? null : (
          <Button
            variant="ghost"
            icon="chevron-right"
            accessibilityLabel="Recolher meu pedido"
            onPress={() => setOrderCollapsed(true)}
            style={{ marginRight: -spacing.md }}
          />
        )}
      </View>
      {lines.length ? (
        <ScrollView style={{ flex: 1 }}>
          {lines.map((line) => (
            <View
              key={line.id}
              style={{
                paddingHorizontal: spacing.x4,
                paddingVertical: spacing.xxl,
                gap: spacing.md,
                borderBottomWidth: 1,
                borderBottomColor: colors.borderDefault,
              }}
            >
              <View>
                <View style={{ flexDirection: 'row', gap: spacing.xl }}>
                  <ThemedText variant="productName" style={{ flex: 1 }}>
                    {line.name}
                  </ThemedText>
                  <ThemedText variant="qty">{brl(lineTotal(line))}</ThemedText>
                </View>
                <LineDetails line={line} />
              </View>
              {locked ? (
                <ThemedText variant="caption">Quantidade: {line.qty}</ThemedText>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <QuantityStepper size="sm" value={line.qty} onChange={(n) => cart.setQty(line.id, n)} label={line.name} />
                  <Button
                    variant="danger"
                    size="sm"
                    icon="excluir"
                    title="Remover"
                    accessibilityLabel={`Remover ${line.name} do pedido`}
                    onPress={() => cart.removeLine(line.id)}
                    style={{ paddingHorizontal: spacing.md, marginRight: -spacing.md }}
                  />
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.x6 }}>
          <IconTile icon="carrinho" tone="brand" size={56} iconSize={26} />
          <ThemedText variant="total">Seu pedido está vazio</ThemedText>
          <ThemedText variant="caption" style={{ textAlign: 'center' }}>
            Toque em um produto do cardápio para adicionar.
          </ThemedText>
        </View>
      )}
      <View
        style={{
          paddingHorizontal: spacing.x4,
          paddingTop: spacing.x3,
          paddingBottom: spacing.x4,
          gap: spacing.xl,
          borderTopWidth: 1,
          borderTopColor: colors.borderDefault,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <ThemedText variant="total">Total</ThemedText>
          <ThemedText variant="productPrice">{brl(total)}</ThemedText>
        </View>
        <Button
          size="lg"
          title={locked ? 'Confirmar envio' : 'Revisar e pedir'}
          disabled={!lines.length}
          onPress={review}
        />
      </View>
    </View>
  );
}

/** Em tela estreita, uma barra embaixo do cardápio leva à revisão. */
export function OrderBar() {
  const { colors } = useTheme();
  const { count, total, locked } = useCart();
  if (!count) return null;
  return (
    <View
      style={{ padding: spacing.xl, backgroundColor: colors.bgSurface, borderTopWidth: 1, borderTopColor: colors.borderDefault }}
    >
      <Button
        size="lg"
        title={`${locked ? 'Confirmar envio' : 'Revisar e pedir'} · ${itemsLabel(count)}`}
        trailing={brl(total)}
        onPress={review}
      />
    </View>
  );
}
