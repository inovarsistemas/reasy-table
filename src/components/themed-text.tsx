import { Text, type TextProps } from 'react-native';

import { type TypeVariant, useTheme } from '@/theme';

export function ThemedText({ variant = 'body', style, ...props }: TextProps & { variant?: TypeVariant }) {
  const { textStyles } = useTheme();
  return <Text style={[textStyles[variant], style]} {...props} />;
}
