import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { Brand } from '@/components/brand';
import { spacing, useTheme } from '@/theme';

import { TopActions } from './top-actions';

/** O topo de todas as telas do cardápio, escuro como o menu lateral: a logo na borda esquerda, `children` e os botões, sempre no mesmo lugar. */
export function TopBar({ children, ...actions }: { children?: ReactNode } & ComponentProps<typeof TopActions>) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xl,
        paddingLeft: spacing.xl,
        paddingRight: spacing.xxl,
        // Altura fixa: a logo é mais alta que os botões.
        height: 72,
        backgroundColor: colors.bgDark,
      }}
    >
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xl }}>
        <Brand />
        {children}
      </View>
      <TopActions {...actions} />
    </View>
  );
}
