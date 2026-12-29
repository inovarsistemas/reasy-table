import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useConnection } from '@/connection/connection-provider';

const HOLD_MS = 2_000;

/** O número da mesa: segurar por 2 segundos abre os ajustes (que pedem a senha de um colaborador). Um toque não faz nada. */
export function SettingsHold({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { tableNumber } = useConnection();
  return (
    <Pressable
      accessibilityLabel={`Mesa ${tableNumber}`}
      delayLongPress={HOLD_MS}
      onLongPress={() => router.push('/ajustes')}
      style={style}
    >
      {children}
    </Pressable>
  );
}
