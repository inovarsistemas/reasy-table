import { Image } from 'expo-image';
import { View } from 'react-native';

import { useDeviceImage, useDeviceSettingsQuery } from '@/data/settings';
import { spacing } from '@/theme';

import { Logo } from './logo';

/** Altura do cabeçalho. A logo fica no canto dele, em cima do menu lateral. */
export const HEADER_HEIGHT = 72;

/** A logo do restaurante, para fundo escuro; sem ela, a da Reasy. */
export function Brand() {
  const { data } = useDeviceImage(useDeviceSettingsQuery().data?.logoImageId ?? null);
  return (
    <View style={{ height: HEADER_HEIGHT, paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center' }}>
      {data?.status === 'ready' ? (
        <Image source={{ uri: data.uri }} autoplay={false} contentFit="contain" style={{ width: 96, height: '100%' }} aria-hidden />
      ) : (
        <Logo height={24} />
      )}
    </View>
  );
}
