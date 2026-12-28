import { View } from 'react-native';

import { radius, type Tone, useTheme } from '@/theme';

import { Icon, type IconName } from './icon';

export function IconTile({
  icon,
  tone = 'info',
  size = 30,
  iconSize = 14,
}: {
  icon: IconName;
  tone?: Tone;
  size?: number;
  iconSize?: number;
}) {
  const { tones } = useTheme();
  const t = tones[tone];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size >= 56 ? radius.lg : size <= 32 ? radius.sm : radius.md,
        borderCurve: 'continuous',
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={iconSize} color={t.fg} />
    </View>
  );
}
