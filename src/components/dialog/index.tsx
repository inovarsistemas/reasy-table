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
  const large = !!o?.cover;
  const button = (a: DialogAction, style?: ViewStyle) => {
    const value = a.value ?? a.label;
    return (
      <Button
        key={value}
        title={a.label}
        size={large ? 'lg' : 'md'}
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
              maxWidth: large ? 860 : 520,
              maxHeight: '100%',
              backgroundColor: colors.bgSurface,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              boxShadow: shadows.sheet,
              overflow: 'hidden',
            }}
          >
            {/* Numa tela baixa, quem encolhe é a imagem. */}
            {large ? <View style={{ height: 340, flexShrink: 1 }}>{o.cover}</View> : null}
            <View style={{ flexShrink: large ? 0 : 1, padding: large ? spacing.x5 : spacing.x4, gap: large ? spacing.x4 : spacing.x3 }}>
              <View style={{ gap: spacing.xl, alignItems: large ? 'center' : 'flex-start' }}>
                {o.icon ? <IconTile icon={o.icon} tone={o.tone ?? 'brand'} size={44} iconSize={20} /> : null}
                <ThemedText variant={large ? 'dialogTitle' : 'alertTitle'} accessibilityRole="header" style={large && { textAlign: 'center' }}>
                  {o.title}
                </ThemedText>
                {o.message ? (
                  <ThemedText variant={large ? 'body' : 'alertText'} numberOfLines={large ? 4 : undefined} style={large && { textAlign: 'center' }}>
                    {o.message}
                  </ThemedText>
                ) : null}
              </View>
              {large ? <View style={{ alignItems: 'center' }}>{o.content}</View> : o.content}
              {row ? (
                <View style={{ flexDirection: 'row', gap: large ? spacing.x3 : spacing.md }}>{actions.map((a) => button(a, { flex: 1 }))}</View>
              ) : (
                <>
                  <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: spacing.md }}>
                    {actions.filter((a) => a.variant !== 'ghost').map((a) => button(a))}
                  </ScrollView>
                  {actions.filter((a) => a.variant === 'ghost').map((a) => button(a))}
                </>
              )}
            </View>
          </View>
        ) : null}
      </Pressable>
    </Modal>
  );
}
