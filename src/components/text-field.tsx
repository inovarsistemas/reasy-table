import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { controlHeight, radius, spacing, useTheme } from '@/theme';

import { Icon, type IconName } from './icon';

type Props = Omit<TextInputProps, 'style' | 'onChange'> & {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  icon?: IconName;
  clearable?: boolean;
  optional?: boolean;
  /** Esconde o rótulo visível (o leitor de tela continua lendo). Use com um placeholder que explique o campo. */
  hideLabel?: boolean;
  /** Para o cabeçalho escuro: sem fundo nem contorno, só uma linha embaixo, com o ícone e o placeholder em laranja. */
  minimal?: boolean;
  error?: string;
  /** Botão à direita dentro do campo (ex.: mostrar senha). */
  trailing?: ReactNode;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/** Campo da Reasy: rótulo acima, contorno forte de 1,5px que escurece no foco. */
export function TextField({
  label,
  value,
  onChangeText,
  icon,
  clearable,
  optional,
  hideLabel,
  minimal,
  error,
  trailing,
  ref,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const { colors, textStyles } = useTheme();
  const [focused, setFocused] = useState(false);
  const showClear = clearable && value.length > 0;
  const borderColor = error
    ? colors.danger700
    : minimal
      ? focused
        ? colors.brand500
        : colors.onDarkMuted
      : focused
        ? colors.ink900
        : colors.borderStrong;
  const fullLabel = optional ? `${label} (opcional)` : label;

  return (
    <View style={{ gap: spacing.sm }}>
      {hideLabel ? null : (
        <Text style={textStyles.label} importantForAccessibility="no" aria-hidden>
          {label}
          {optional ? <Text style={{ fontWeight: '500', color: colors.ink700 }}> (opcional)</Text> : null}
        </Text>
      )}
      <View
        style={{
          height: controlHeight.md,
          borderColor,
          ...(minimal
            ? { borderBottomWidth: 1 }
            : { borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.bgSurface }),
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        {icon ? (
          <View style={{ position: 'absolute', left: minimal ? spacing.xs : spacing.xxl }} pointerEvents="none">
            <Icon name={icon} size={20} color={minimal ? colors.brand500 : colors.ink700} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel={fullLabel}
          placeholderTextColor={minimal ? colors.brand500 : colors.ink500}
          // Cursor, alças e seleção no laranja da marca. No iOS, selectionColor pinta os três (a faixa já sai
          // translúcida); no Android, a faixa usa a versão translúcida e cursor e alças a cor cheia.
          cursorColor={colors.brand500}
          selectionHandleColor={colors.brand500}
          selectionColor={Platform.OS === 'ios' ? colors.brand500 : colors.brandSelection}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            textStyles.body,
            {
              flex: 1,
              height: '100%',
              color: minimal ? colors.onDark : colors.ink900,
              paddingLeft: icon ? (minimal ? 36 : 44) : spacing.xxl,
              paddingRight: showClear || trailing ? spacing.xs : spacing.xxl,
              paddingVertical: 0,
            },
          ]}
          {...input}
        />
        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Limpar ${label.toLowerCase()}`}
            onPress={() => onChangeText('')}
            hitSlop={4}
            style={{ width: 40, height: 40, marginRight: spacing.xs, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="fechar" size={18} color={minimal ? colors.onDark : colors.ink700} />
          </Pressable>
        ) : null}
        {trailing}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[textStyles.caption, { color: colors.danger700, fontWeight: '600' }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
