import { Text, View } from 'react-native';

import { radius, spacing, type Tone, useTheme } from '@/theme';

/** Status sempre com palavra: o Badge carrega o rótulo, nunca só a cor. */
export function Badge({ tone = 'neutral', label }: { tone?: Tone; label: string }) {
  const { tones, textStyles } = useTheme();
  const t = tones[tone];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        minHeight: 20,
        justifyContent: 'center',
        paddingHorizontal: spacing.md,
        borderRadius: radius.full,
        backgroundColor: t.bg,
      }}
    >
      <Text numberOfLines={1} style={[textStyles.badge, { color: t.fg }]}>
        {label}
      </Text>
    </View>
  );
}
