import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { MARKS } from './marks';

/** Logo da Reasy ("reasy" com a cloche) ou só o símbolo (a cloche). A largura segue a proporção do desenho. */
export function Logo({
  variant = 'logo',
  height = 32,
  color,
}: {
  variant?: keyof typeof MARKS;
  height?: number;
  color?: string;
}) {
  const { colors } = useTheme();
  const m = MARKS[variant];
  return (
    <Svg width={Math.round((height * m.w) / m.h)} height={height} viewBox={`0 0 ${m.w} ${m.h}`} aria-hidden>
      <Path d={m.d} fill={color ?? colors.brand500} fillRule="evenodd" />
    </Svg>
  );
}
