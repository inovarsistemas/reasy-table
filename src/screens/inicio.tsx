import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useTable } from '@/table/table-provider';
import { spacing } from '@/theme';

/** Começo do cardápio. Grupos e produtos entram na etapa 2 (docs/plano.md). */
export function Inicio() {
  const { storeName } = useConnection();
  const { number } = useTable();
  return (
    <View style={{ flex: 1, padding: spacing.x6, gap: spacing.md }}>
      <ThemedText variant="pageTitle" accessibilityRole="header">
        {storeName}
      </ThemedText>
      <ThemedText variant="bodySecondary">Mesa {number}. O cardápio aparece aqui na próxima etapa.</ThemedText>
    </View>
  );
}
