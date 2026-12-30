import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { HEADER_HEIGHT } from '@/components/brand';
import { useMenuOnly } from '@/data/queries';
import { spacing, useTheme } from '@/theme';

import { TopActions } from './top-actions';

/** O topo de todas as telas do cardápio, escuro e emendado no menu lateral, que leva a logo no canto: `children` à esquerda e os botões, sempre no mesmo lugar. */
export function TopBar({ children, ...actions }: { children?: ReactNode } & ComponentProps<typeof TopActions>) {
  const { colors } = useTheme();
  const menuOnly = useMenuOnly();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xl,
        paddingLeft: spacing.xl,
        // A barra de botões encosta na borda.
        paddingRight: menuOnly ? spacing.xxl : 0,
        height: HEADER_HEIGHT,
        backgroundColor: colors.bgDark,
      }}
    >
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xl }}>
        {children}
      </View>
      <TopActions {...actions} />
    </View>
  );
}
