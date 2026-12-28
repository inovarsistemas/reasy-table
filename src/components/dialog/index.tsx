import { useState, useSyncExternalStore } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { Button } from '../button';
import { IconTile } from '../icon-tile';
import { ThemedText } from '../themed-text';
import { current, settle, subscribe } from './store';

export { dialog, type DialogAction, type DialogOptions } from './store';

/** Desenha o diálogo da vez. Monte uma vez só, no layout raiz, acima das telas. */
export function DialogHost() {
  const { colors, shadows } = useTheme();
  const entry = useSyncExternalStore(subscribe, current, current);
  // Guarda o último diálogo para o cartão continuar visível enquanto o fundo some (fade de saída).
  const [shown, setShown] = useState(entry);
  if (entry && entry !== shown) setShown(entry);
  const o = (entry ?? shown)?.options;
  const dismissable = o?.dismissable ?? true;
  const dismiss = () => {
    if (entry && dismissable) settle(entry.id, null);
  };
  const actions = o?.actions ?? [];
  const row = actions.length === 2;

  return (
    <Modal
      visible={!!entry}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <Pressable
        accessible={false}
        onPress={dismiss}
        style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.x5 }}
      >
        {o ? (
          <View
            accessibilityRole="alert"
            accessibilityViewIsModal
            onStartShouldSetResponder={() => true}
            style={{
              width: '100%',
              maxWidth: 460,
              backgroundColor: colors.bgSurface,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              boxShadow: shadows.sheet,
              padding: spacing.x4,
              gap: spacing.x3,
            }}
          >
            <View style={{ gap: spacing.xl, alignItems: 'flex-start' }}>
              {o.icon ? <IconTile icon={o.icon} tone={o.tone ?? 'brand'} size={44} iconSize={20} /> : null}
              <ThemedText variant="alertTitle" accessibilityRole="header">
                {o.title}
              </ThemedText>
              {o.message ? <ThemedText variant="alertText">{o.message}</ThemedText> : null}
            </View>
            <View style={{ flexDirection: row ? 'row' : 'column', gap: spacing.md }}>
              {actions.map((a) => (
                <Button
                  key={a.value ?? a.label}
                  title={a.label}
                  variant={a.variant ?? 'secondary'}
                  onPress={() => entry && settle(entry.id, a.value ?? a.label)}
                  style={row ? { flex: 1 } : undefined}
                />
              ))}
            </View>
          </View>
        ) : null}
      </Pressable>
    </Modal>
  );
}
