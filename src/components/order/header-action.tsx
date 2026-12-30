import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { LucideIcon } from '@/components/lucide';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme';

/** Uma parte da barra de botões do cabeçalho: ícone à esquerda e o texto em duas linhas. `badge` fica no canto do ícone. */
export function HeaderAction({
  icon,
  lines,
  accessibilityLabel = lines.join(' '),
  badge,
  onPress,
}: {
  icon: string;
  lines: [string, string];
  accessibilityLabel?: string;
  badge?: ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xl,
        paddingHorizontal: spacing.x3,
        backgroundColor: pressed ? colors.actionPressed : colors.action,
      })}
    >
      <View>
        <LucideIcon name={icon} size={30} color={colors.onAction} />
        {badge}
      </View>
      <ThemedText
        variant="captionStrong"
        style={{ color: colors.onAction, textTransform: 'uppercase', letterSpacing: 0.8 }}
      >
        {lines.join('\n')}
      </ThemedText>
    </Pressable>
  );
}
