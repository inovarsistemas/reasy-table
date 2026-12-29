import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { useCatalogPhoto } from '@/data/catalog-images';
import { radius, useTheme } from '@/theme';

/** Ícone de talheres em PNG: bem mais leve que um SVG por card numa lista longa. */
const PLACEHOLDER = require('../../assets/images/talheres.png');

/** Quadro da foto. Sem `uri`, mostra o que vier em `children` (o ícone de "sem foto"). */
function PhotoFrame({
  uri,
  photoKey,
  style,
  children,
}: {
  uri: string | null;
  photoKey: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          borderRadius: radius.md,
          borderCurve: 'continuous',
          overflow: 'hidden',
          backgroundColor: colors.bgSubtle,
          borderWidth: uri ? 0 : 1,
          borderColor: colors.borderDefault,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {uri ? (
        // key: o ícone de "sem foto" também é uma Image. Sem a chave, o React reaproveita a view dele e a foto é
        // aberta no tamanho do ícone e esticada: sai borrada e serrilhada.
        // absoluteFill: a foto preenche o quadro e nunca muda o tamanho dele.
        // recyclingKey: na lista reciclada o card troca de produto sem remontar; sem a chave, a foto anterior
        // apareceria por um instante. autoplay: GIF fica parado, para não pesar na lista.
        <Image
          key="foto"
          source={{ uri }}
          recyclingKey={photoKey}
          autoplay={false}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
        />
      ) : (
        children
      )}
    </View>
  );
}

/**
 * Foto do produto vinda do PDV. Enquanto carrega, se o Reasy ainda está baixando ou se não há foto,
 * mostra o quadro com o ícone de talheres (o "sem foto" do design).
 */
export function ProductPhoto({
  productId,
  iconSize,
  style,
}: {
  productId: number;
  iconSize: number;
  /** Tamanho e forma do quadro (width/height). */
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { data } = useCatalogPhoto('produtos', productId);
  return (
    <PhotoFrame uri={data?.status === 'ready' ? data.uri : null} photoKey={String(productId)} style={style}>
      <Image source={PLACEHOLDER} tintColor={colors.ink700} style={{ width: iconSize, height: iconSize }} />
    </PhotoFrame>
  );
}

/** Foto do grupo do cardápio. `imageGroupId` null (grupo sem foto) não chama o PDV: fica o ícone. */
export function GroupPhoto({
  imageGroupId,
  icon,
  style,
}: {
  imageGroupId: number | null;
  icon: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { data } = useCatalogPhoto('grupos', imageGroupId);
  return (
    <PhotoFrame uri={data?.status === 'ready' ? data.uri : null} photoKey={String(imageGroupId)} style={style}>
      <Icon name={icon} size={24} color={colors.ink700} />
    </PhotoFrame>
  );
}
