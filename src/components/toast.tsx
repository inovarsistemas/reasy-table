import { useEffect, useState, useSyncExternalStore } from 'react';
import { Animated, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

const SHOW_MS = 4_000;
const FADE_MS = 200;

type Toast = { id: number; text: string };
let current: Toast | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const set = (next: Toast | null) => {
  current = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Aviso de que algo deu certo. Some sozinho e não segura nenhum toque. O que precisa de resposta usa o dialog. */
export const toast = { success: (text: string) => set({ id: ++seq, text }) };

/** Desenha o aviso da vez. Monte uma vez só, no layout raiz, acima das telas. */
export function ToastHost() {
  const shown = useSyncExternalStore(subscribe, () => current, () => current);
  return shown ? <Bubble key={shown.id} toast={shown} /> : null;
}

function Bubble({ toast: { id, text } }: { toast: Toast }) {
  const { colors, shadows } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const fade = (toValue: number) => Animated.timing(opacity, { toValue, duration: FADE_MS, useNativeDriver: true });
    fade(1).start();
    const timer = setTimeout(() => fade(0).start(() => current?.id === id && set(null)), SHOW_MS);
    return () => clearTimeout(timer);
  }, [id, opacity]);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: spacing.x6, alignItems: 'center', paddingHorizontal: spacing.x5 }}
    >
      <Animated.View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          opacity,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xl,
          paddingHorizontal: spacing.x4,
          paddingVertical: spacing.x3,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          backgroundColor: colors.success700,
          boxShadow: shadows.raised,
        }}
      >
        <Icon name="confirmar" size={24} color={colors.onAction} />
        <ThemedText variant="total" style={{ flexShrink: 1, color: colors.onAction }}>
          {text}
        </ThemedText>
      </Animated.View>
    </View>
  );
}
