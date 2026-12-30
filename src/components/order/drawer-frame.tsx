import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme';
import { brl } from '@/utils/format';

import { closeOrder, useOrderDrawerWidth } from './drawer';

/** O conteúdo do OrderDrawer, igual no carrinho, na conta e no garçom: faixa com o título, a lista e o rodapé com o total. */
export function DrawerFrame({
  title,
  closeLabel,
  action,
  notice,
  footer,
  children,
}: {
  title: string;
  closeLabel: string;
  /** Botão ao lado do X. */
  action?: ReactNode;
  /** Aviso fixo entre a lista e o rodapé. */
  notice?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const wide = useOrderDrawerWidth() >= 800;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgSurface }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xl,
          paddingLeft: spacing.x5,
          paddingRight: spacing.xl,
          paddingVertical: spacing.xl,
          backgroundColor: colors.action,
        }}
      >
        {/* Do tamanho do lado dos botões: o título fica no centro. Em painel estreito, ele vai para a esquerda. */}
        {wide ? <View style={{ flex: 1 }} /> : null}
        <ThemedText
          variant="dialogTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={{ flex: wide ? undefined : 1, color: colors.onAction }}
        >
          {title}
        </ThemedText>
        <View style={{ flex: wide ? 1 : undefined, flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md }}>
          {action}
          <Button variant="surface" icon="fechar" iconSize={20} accessibilityLabel={closeLabel} onPress={() => closeOrder()} />
        </View>
      </View>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bgPage }}
        contentContainerStyle={{ gap: spacing.xl, paddingHorizontal: spacing.x5, paddingVertical: spacing.x3 }}
      >
        {children}
      </ScrollView>
      {notice}
      {footer ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: spacing.xl,
            paddingHorizontal: spacing.x5,
            paddingVertical: spacing.x3,
            borderTopWidth: 1,
            borderTopColor: colors.borderDefault,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/** O total, à esquerda no rodapé. */
export function DrawerTotal({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flexGrow: 1 }}>
      <ThemedText variant="caption">{label}</ThemedText>
      <ThemedText variant="pageTitle">{brl(value)}</ThemedText>
    </View>
  );
}
