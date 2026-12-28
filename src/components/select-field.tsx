import { useMemo, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { controlHeight, radius, spacing, useTheme } from '@/theme';

import { Icon } from './icon';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

export type SelectOption = { value: string; label: string; description?: string };

type Props = {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  error?: string;
};

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Campo de escolha da Reasy. Abre a lista numa folha nativa, com busca opcional. */
export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Escolha',
  searchable,
  searchPlaceholder = 'Buscar',
  emptyText = 'Nada encontrado',
  disabled,
  error,
}: Props) {
  const { colors, textStyles } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return options;
    return options.filter((o) => normalize(`${o.label} ${o.description ?? ''}`).includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <View style={{ gap: spacing.sm }}>
        <Text style={textStyles.label} importantForAccessibility="no" aria-hidden>
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
          accessibilityHint="Abre a lista de opções"
          accessibilityState={{ disabled: !!disabled }}
          disabled={disabled}
          onPress={() => setOpen(true)}
          style={({ pressed }) => ({
            height: controlHeight.md,
            borderWidth: 1.5,
            borderColor: error ? colors.danger700 : pressed ? colors.ink700 : colors.borderStrong,
            opacity: disabled ? 0.6 : 1,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor: colors.bgSurface,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: spacing.xxl,
            paddingRight: spacing.xxl,
            gap: spacing.md,
          })}
        >
          <Text
            numberOfLines={1}
            style={[textStyles.body, { flex: 1, color: selected ? colors.ink900 : colors.ink500 }]}
          >
            {selected?.label ?? placeholder}
          </Text>
          <Icon name="chevron-down" size={20} color={colors.ink700} />
        </Pressable>
        {error ? (
          <Text accessibilityLiveRegion="polite" style={[textStyles.caption, { color: colors.danger700, fontWeight: '600' }]}>
            {error}
          </Text>
        ) : null}
      </View>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
        onRequestClose={close}
      >
        <SafeAreaView edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bgSurface }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: spacing.x3,
              paddingRight: spacing.xs,
              height: 56,
              borderBottomWidth: 1,
              borderBottomColor: colors.borderDefault,
            }}
          >
            <ThemedText variant="screenTitle" accessibilityRole="header">
              {label}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={close}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="fechar" size={20} color={colors.ink900} />
            </Pressable>
          </View>
          {searchable ? (
            <View style={{ padding: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.borderDefault }}>
              <TextField
                label="Buscar"
                placeholder={searchPlaceholder}
                value={query}
                onChangeText={setQuery}
                icon="pesquisar"
                clearable
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <ThemedText variant="bodySecondary" style={{ textAlign: 'center', padding: spacing.x5 }}>
                {emptyText}
              </ThemedText>
            }
            renderItem={({ item }) => {
              const on = item.value === value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    onChange(item.value);
                    close();
                  }}
                  style={({ pressed }) => ({
                    minHeight: 56,
                    paddingHorizontal: spacing.x3,
                    paddingVertical: spacing.lg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.xl,
                    backgroundColor: pressed ? colors.bgMuted : on ? colors.brand50 : colors.bgSurface,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderDefault,
                  })}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText variant="body" style={{ fontWeight: on ? '700' : '400' }}>
                      {item.label}
                    </ThemedText>
                    {item.description ? <ThemedText variant="meta">{item.description}</ThemedText> : null}
                  </View>
                  {on ? <Icon name="confirmar" size={18} color={colors.action} /> : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}
