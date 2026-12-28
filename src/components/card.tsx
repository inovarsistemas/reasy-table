import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useTheme } from '@/theme';

/** Superfície branca com borda fina e sombra de cartão. Com `onPress`, o cartão inteiro é um botão. */
export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { colors, shadows } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    boxShadow: shadows.card,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, { overflow: 'hidden' }, pressed && { backgroundColor: colors.bgMuted }, style]}
    >
      {children}
    </Pressable>
  );
}
