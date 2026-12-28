import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';
import { PIN_LENGTH } from '@/table/pin';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'apagar'];
const KEY_WIDTH = 88;

/** Teclado de PIN na tela, sem abrir o do sistema. Chama `onComplete` no último número e se limpa. */
export function PinPad({
  title,
  message,
  disabled,
  onComplete,
}: {
  title: string;
  /** Erro da última tentativa. Some quando a pessoa volta a digitar. */
  message?: string;
  disabled?: boolean;
  onComplete: (pin: string) => void;
}) {
  const { colors } = useTheme();
  const [pin, setPin] = useState('');
  // Em tela baixa as teclas encolhem para o teclado caber inteiro, sem rolar.
  const short = useWindowDimensions().height < 500;
  const keyHeight = short ? 44 : 60;
  const gap = short ? spacing.md : spacing.xl;

  const press = (key: string) => {
    if (key === 'apagar') return setPin(pin.slice(0, -1));
    const next = pin + key;
    if (next.length < PIN_LENGTH) return setPin(next);
    setPin('');
    onComplete(next);
  };

  return (
    <View style={{ alignItems: 'center', gap: short ? spacing.lg : spacing.x4 }}>
      <ThemedText variant="dialogTitle" accessibilityRole="header">
        {title}
      </ThemedText>
      <View
        accessible
        accessibilityLabel={`${pin.length} de ${PIN_LENGTH} números digitados`}
        style={{ flexDirection: 'row', gap: spacing.x3 }}
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View
            key={i}
            style={{
              width: 16,
              height: 16,
              borderRadius: radius.full,
              borderWidth: 2,
              borderColor: i < pin.length ? colors.action : colors.borderStrong,
              backgroundColor: i < pin.length ? colors.action : 'transparent',
            }}
          />
        ))}
      </View>
      {/* Altura fixa: o teclado não pula quando o erro aparece. */}
      <ThemedText
        variant="captionStrong"
        accessibilityLiveRegion="polite"
        style={{ minHeight: 16, color: colors.danger700 }}
      >
        {pin ? '' : (message ?? '')}
      </ThemedText>
      <View style={{ width: KEY_WIDTH * 3 + gap * 2, flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {KEYS.map((key) =>
          key ? (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'apagar' ? 'Apagar' : key}
              accessibilityState={{ disabled: !!disabled }}
              disabled={disabled}
              onPress={() => press(key)}
              style={({ pressed }) => ({
                width: KEY_WIDTH,
                height: keyHeight,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: colors.borderDefault,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: disabled ? 0.45 : 1,
                backgroundColor: pressed ? colors.bgMuted : colors.bgSurface,
              })}
            >
              {key === 'apagar' ? <Icon name="chevron-left" size={24} /> : <ThemedText variant="key">{key}</ThemedText>}
            </Pressable>
          ) : (
            <View key="vazio" style={{ width: KEY_WIDTH, height: keyHeight }} />
          ),
        )}
      </View>
    </View>
  );
}
