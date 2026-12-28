import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

import { Logo } from './logo';
import { ThemedText } from './themed-text';

/**
 * Telas de quem instala o tablet (parear, entrar, escolher a mesa, ajustes): o painel escuro à esquerda diz o
 * que fazer e o conteúdo fica à direita.
 */
export function SetupLayout({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: string;
  /** Ações secundárias, no pé do painel escuro. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pad = height < 500 ? spacing.x5 : spacing.x7;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgPage }}>
      <View
        style={{
          width: Math.min(420, width * 0.36),
          backgroundColor: colors.bgDark,
          paddingLeft: Math.max(insets.left, pad),
          paddingRight: pad,
          paddingVertical: pad,
          gap: spacing.x5,
        }}
      >
        <Logo height={36} />
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
          <ThemedText variant="pageTitle" accessibilityRole="header" style={{ color: colors.onDark }}>
            {title}
          </ThemedText>
          {description ? (
            <ThemedText variant="body" style={{ color: colors.onDarkSecondary }}>
              {description}
            </ThemedText>
          ) : null}
        </View>
        {footer}
      </View>
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        bottomOffset={spacing.x5}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingVertical: pad,
          paddingLeft: pad,
          paddingRight: Math.max(insets.right, pad),
        }}
      >
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}
