import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { spacing, useTheme } from '@/theme';

import { TopActions } from './top-actions';

/** O topo de todas as telas do cardápio: `children` à esquerda e os botões, sempre no mesmo lugar. */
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
        paddingVertical: spacing.xxl,
        backgroundColor: colors.bgSurface,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderDefault,
      }}
    >
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xl }}>{children}</View>
      <TopActions {...actions} />
    </View>
  );
}
