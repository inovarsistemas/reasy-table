import { Image } from 'expo-image';
import { View } from 'react-native';

import { useDeviceImage, useDeviceSettingsQuery } from '@/data/settings';

import { Logo } from './logo';

export const BRAND_WIDTH = 80;

/** A logo do restaurante, para fundo escuro; sem ela, a da Reasy. */
export function Brand() {
  const { data } = useDeviceImage(useDeviceSettingsQuery().data?.logoImageId ?? null);
  return (
    <View style={{ width: BRAND_WIDTH, height: 56, alignItems: 'center', justifyContent: 'center' }}>
      {data?.status === 'ready' ? (
        <Image source={{ uri: data.uri }} autoplay={false} contentFit="contain" style={{ width: '100%', height: '100%' }} aria-hidden />
      ) : (
        <Logo height={24} />
      )}
    </View>
  );
}
