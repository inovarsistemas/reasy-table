import { Pressable, View } from 'react-native';

import { useTablesQuery } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';

import { LoadState } from './load-state';
import { ThemedText } from './themed-text';

const STATUS = { livre: 'Livre', ocupada: 'Em uso', conta: 'Pediu a conta' } as const;

/** As mesas do PDV, para dizer em qual este tablet fica. Uma mesa em uso também pode ser escolhida. */
export function TablePicker({ current, onPick }: { current?: number | null; onPick: (number: number) => void }) {
  const { colors } = useTheme();
  const { data, error, isFetching, refetch } = useTablesQuery();

  if (!data) return <LoadState error={error} retrying={isFetching} onRetry={() => refetch()} label="Buscando as mesas…" />;
  if (!data.usesTables || data.tables.length === 0) {
    return (
      <LoadState
        error={new Error()}
        message={
          data.usesTables
            ? 'Este PDV ainda não tem mesas. Informe a quantidade de mesas nas configurações do Food no PDV.'
            : 'O uso de mesas está desligado neste PDV. Ligue nas configurações do Food e tente de novo.'
        }
        retrying={isFetching}
        onRetry={() => refetch()}
      />
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xl }}>
      {data.tables.map((t) => {
        const selected = t.number === current;
        const status = STATUS[t.status as keyof typeof STATUS] ?? '';
        return (
          <Pressable
            key={t.number}
            accessibilityRole="button"
            accessibilityLabel={`Mesa ${t.number}. ${status}`}
            accessibilityState={{ selected }}
            onPress={() => onPick(t.number)}
            style={({ pressed }) => ({
              width: 116,
              minHeight: 84,
              padding: spacing.xl,
              justifyContent: 'space-between',
              borderRadius: radius.md,
              borderCurve: 'continuous',
              borderWidth: selected ? 2 : 1,
              borderColor: selected ? colors.action : colors.borderDefault,
              backgroundColor: pressed ? colors.bgMuted : selected ? colors.brand50 : colors.bgSurface,
            })}
          >
            <ThemedText variant="tileNumber">{t.number}</ThemedText>
            <ThemedText variant="caption">{status}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
