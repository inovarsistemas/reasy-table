import { ActivityIndicator, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { spacing, useTheme } from '@/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

/**
 * Carregando ou erro de uma consulta ao PDV, no lugar do conteúdo.
 * Só aparece quando não há dado nenhum para mostrar: com dado em cache, a tela segue com ele.
 */
export function LoadState({
  error,
  onRetry,
  retrying,
  label = 'Carregando…',
  message,
}: {
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  label?: string;
  /** No lugar da mensagem do erro. */
  message?: string;
}) {
  const { colors } = useTheme();
  if (!error) {
    return (
      <View accessible accessibilityLabel={label} style={{ alignItems: 'center', gap: spacing.lg, padding: spacing.x5 }}>
        <ActivityIndicator color={colors.action} />
        <ThemedText variant="bodySecondary">{label}</ThemedText>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center', gap: spacing.xl, padding: spacing.x5 }}>
      <ThemedText variant="bodySecondary" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
        {message ?? errorMessage(error)}
      </ThemedText>
      {onRetry ? <Button variant="secondary" size="sm" title="Tentar de novo" loading={retrying} onPress={onRetry} /> : null}
    </View>
  );
}
