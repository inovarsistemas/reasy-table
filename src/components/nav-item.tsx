import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';
import { fitWord } from '@/utils/fit';

import { ThemedText } from './themed-text';

export type NavItemProps = {
  label: string;
  /** Sem ícone, o item fica mais baixo. */
  icon?: (color: string) => ReactNode;
  on: boolean;
  open: () => void;
  /** Letras de uma palavra que cabem na largura do item. */
  wordMax?: number;
};

/** Opção das colunas escuras: o menu lateral e os grupos do cardápio. */
export function NavItem({ label, icon, on, open, wordMax = 10 }: NavItemProps) {
  const { colors, textStyles } = useTheme();
  const color = colors.onAction;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      onPress={open}
      style={({ pressed }) => ({
        minHeight: icon ? 76 : 56,
        paddingVertical: spacing.sm,
        // A mesma distância da borda que o quadro da mesa.
        marginHorizontal: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: on ? colors.brand500 : pressed ? colors.darkHover : 'transparent',
      })}
    >
      {icon?.(color)}
      <ThemedText variant="nav" style={{ color, fontSize: fitWord(label, textStyles.nav.fontSize, wordMax), textAlign: 'center' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}
