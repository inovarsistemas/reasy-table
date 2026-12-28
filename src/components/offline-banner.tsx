import { View } from 'react-native';

import { useConnection } from '@/connection/connection-provider';
import { spacing, useTheme } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

/** Faixa no topo quando o PDV parou de responder. */
export function OfflineBanner() {
  const { colors } = useTheme();
  const { status } = useConnection();
  if (status !== 'offline') return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.x5,
        paddingVertical: spacing.lg,
        backgroundColor: colors.warning50,
      }}
    >
      <Icon name="wifi-off" size={18} color={colors.warning700} />
      <ThemedText variant="captionStrong" style={{ flex: 1, color: colors.warning700 }}>
        Sem conexão com o restaurante. Se precisar de algo agora, chame o garçom.
      </ThemedText>
    </View>
  );
}
