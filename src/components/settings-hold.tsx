import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useTable } from '@/table/table-provider';

const HOLD_MS = 2_000;

/** O número da mesa: segurar por 2 segundos abre os ajustes (que pedem o PIN). Um toque não faz nada. */
export function SettingsHold({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { number } = useTable();
  return (
    <Pressable
      accessibilityLabel={`Mesa ${number}`}
      delayLongPress={HOLD_MS}
      onLongPress={() => router.push('/ajustes')}
      style={style}
    >
      {children}
    </Pressable>
  );
}
