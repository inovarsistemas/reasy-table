import { useState, useSyncExternalStore } from 'react';
import { Modal, Pressable, ScrollView, View, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { Button } from '../button';
import { IconTile } from '../icon-tile';
import { ThemedText } from '../themed-text';
import { current, settle, subscribe, type DialogAction } from './store';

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
  const button = (a: DialogAction, style?: ViewStyle) => {
    const value = a.value ?? a.label;
    return (
      <Button
        key={value}
        title={a.label}
        variant={a.variant ?? 'secondary'}
        onPress={() => entry && settle(entry.id, value)}
        style={style}
      />
    );
  };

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
              maxHeight: '100%',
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
            {o.content}
            {row ? (
              <View style={{ flexDirection: 'row', gap: spacing.md }}>{actions.map((a) => button(a, { flex: 1 }))}</View>
            ) : (
              <>
                <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: spacing.md }}>
                  {actions.filter((a) => a.variant !== 'ghost').map((a) => button(a))}
                </ScrollView>
                {actions.filter((a) => a.variant === 'ghost').map((a) => button(a))}
              </>
            )}
          </View>
        ) : null}
      </Pressable>
    </Modal>
  );
}
