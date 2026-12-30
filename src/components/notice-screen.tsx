import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, type Tone, useTheme } from '@/theme';

import type { IconName } from './icon';
import { IconTile } from './icon-tile';
import { ThemedText } from './themed-text';

/** Tela de aviso em página inteira (PDV não encontrado, Food desligado). */
export function NoticeScreen({
  icon,
  tone = 'warning',
  title,
  description,
  children,
}: {
  icon: IconName;
  tone?: Tone;
  title: string;
  description: string;
  /** Ações (botões) abaixo do texto. */
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bgSurface,
        paddingTop: insets.top + spacing.x5,
        paddingBottom: Math.max(insets.bottom, spacing.x4),
        paddingHorizontal: spacing.x4,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.x5,
      }}
    >
      <View style={{ width: '100%', maxWidth: 520, gap: spacing.x3 }}>
        <IconTile icon={icon} tone={tone} size={56} iconSize={26} />
        <ThemedText variant="dialogTitle" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText variant="bodySecondary" style={{ fontSize: 17.5, lineHeight: 26 }}>
          {description}
        </ThemedText>
      </View>
      <View style={{ width: '100%', maxWidth: 520, gap: spacing.lg }}>{children}</View>
    </View>
  );
}
