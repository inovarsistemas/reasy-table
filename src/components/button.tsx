import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { type Colors, controlHeight, radius, spacing, useTheme } from '@/theme';

import { Icon, type IconName } from './icon';

const makeVariants = (colors: Colors) => ({
  primary: { bg: colors.action, pressed: colors.actionPressed, fg: colors.onAction, border: 'transparent' },
  secondary: { bg: colors.bgSurface, pressed: colors.brand50, fg: colors.brand700, border: colors.brand700 },
  /** Cinza, para apoiar um destaque em laranja ao lado. */
  neutral: { bg: colors.borderDefault, pressed: colors.ink300, fg: colors.ink900, border: 'transparent' },
  ghost: { bg: 'transparent', pressed: colors.bgMuted, fg: colors.ink900, border: 'transparent' },
  /** O ghost sobre fundo escuro. */
  ghostDark: { bg: 'transparent', pressed: colors.darkHover, fg: colors.onDark, border: 'transparent' },
  /** Conclui: enviar o pedido. */
  success: { bg: colors.success700, pressed: colors.successPressed, fg: colors.onAction, border: 'transparent' },
  /** O ghost sobre uma faixa colorida. */
  surface: { bg: colors.bgSurface, pressed: colors.bgMuted, fg: colors.ink900, border: 'transparent' },
  danger: { bg: 'transparent', pressed: colors.danger50, fg: colors.danger700, border: 'transparent' },
});

const sizes = {
  sm: { height: controlHeight.sm, paddingHorizontal: spacing.xxl, text: 'buttonSm', icon: 14 },
  md: { height: controlHeight.md, paddingHorizontal: spacing.x3, text: 'button', icon: 16 },
  lg: { height: controlHeight.lg, paddingHorizontal: spacing.x4, text: 'button', icon: 18 },
} as const;

type Props = {
  variant?: keyof ReturnType<typeof makeVariants>;
  size?: keyof typeof sizes;
  /** Texto do botão. Sem title, é um botão só de ícone e precisa de accessibilityLabel. */
  title?: string;
  icon?: IconName;
  iconSize?: number;
  /** Conteúdo à direita do texto, como o total do pedido. */
  trailing?: ReactNode;
  accessibilityLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  variant = 'primary',
  size = 'md',
  title,
  icon,
  iconSize,
  trailing,
  accessibilityLabel,
  disabled,
  loading,
  onPress,
  style,
}: Props) {
  const { colors, textStyles } = useTheme();
  const v = makeVariants(colors)[variant];
  const s = sizes[size];
  const text = textStyles[s.text];
  const iconOnly = !title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      hitSlop={iconOnly ? 4 : undefined}
      style={({ pressed }) => [
        {
          height: s.height,
          minWidth: iconOnly ? s.height : undefined,
          paddingHorizontal: iconOnly ? 0 : s.paddingHorizontal,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: trailing ? 'space-between' : 'center',
          gap: spacing.md,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          borderWidth: 1.5,
          borderColor: v.border,
          backgroundColor: pressed ? v.pressed : v.bg,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexShrink: 1 }}>
            {icon ? <Icon name={icon} size={iconSize ?? s.icon} color={v.fg} /> : null}
            {title ? (
              <Text numberOfLines={1} style={[text, { color: v.fg }]}>
                {title}
              </Text>
            ) : null}
          </View>
          {typeof trailing === 'string' ? (
            <Text numberOfLines={1} style={[text, { flexShrink: 0, color: v.fg, fontVariant: ['tabular-nums'] }]}>{trailing}</Text>
          ) : (
            trailing
          )}
        </>
      )}
    </Pressable>
  );
}
