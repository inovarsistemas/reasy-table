import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Banner } from '@/api/types';
import { Card } from '@/components/card';
import { dialog } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { SIDEBAR_WIDTH } from '@/components/sidebar';
import { ThemedText } from '@/components/themed-text';
import { useFindProduct } from '@/data/queries';
import { useDeviceImage } from '@/data/settings';
import { openProduct } from '@/screens/produto/open';
import { spacing, useTheme } from '@/theme';

const RATIO = 3;
/** Com mais de um, o próximo aparece cortado na borda: é o que mostra que dá para arrastar. */
const PEEK = 0.72;

function BannerCard({ banner, width, onPress }: { banner: Banner; width: number; onPress?: () => void }) {
  const { colors } = useTheme();
  const unavailable = banner.target?.available === false;
  const { data } = useDeviceImage(unavailable ? null : banner.imageId);
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={banner.description}
      style={{ width, height: width / RATIO, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgSubtle }}
    >
      {unavailable ? (
        <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.x4 }}>
          <Icon name="talheres" size={36} color={colors.ink700} />
          <ThemedText variant="total">Produto indisponível</ThemedText>
          <ThemedText variant="bodySecondary" numberOfLines={1}>
            {banner.description}
          </ThemedText>
        </View>
      ) : data?.status === 'ready' ? (
        <Image
          source={{ uri: data.uri }}
          accessibilityLabel={banner.description}
          autoplay={false}
          contentFit="cover"
          transition={150}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <ThemedText variant="groupTitle" numberOfLines={2} style={{ padding: spacing.x4, textAlign: 'center' }}>
          {banner.description}
        </ThemedText>
      )}
    </Card>
  );
}

/** Banners do restaurante, na ordem do cadastro. */
export function Banners({ banners, onGroup }: { banners: Banner[]; onGroup: (name: string) => void }) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const findProduct = useFindProduct();
  const [opening, setOpening] = useState(false);
  if (!banners.length) return null;
  const full = window.width - insets.left - SIDEBAR_WIDTH - 2 * spacing.x6;
  const width = Math.round(banners.length > 1 ? full * PEEK : full);

  const openById = async (id: number) => {
    if (opening) return;
    setOpening(true);
    const product = await findProduct(id).catch(() => null);
    setOpening(false);
    if (product) return openProduct(product);
    await dialog.alert({ title: 'Não deu para abrir este produto', message: 'Procure por ele no cardápio.', icon: 'alerta', tone: 'warning' });
  };
  const action = ({ target }: Banner) => {
    if (!target?.available) return undefined;
    if (target.type === 'product' && target.productId != null) return () => void openById(target.productId!);
    if (target.type === 'group' && target.groupName) return () => onGroup(target.groupName!);
    return undefined;
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + spacing.xl}
      decelerationRate="fast"
      // Encosta na borda da tela ao arrastar, sem perder a margem do conteúdo.
      style={{ marginHorizontal: -spacing.x6 }}
      contentContainerStyle={{ gap: spacing.xl, paddingHorizontal: spacing.x6 }}
    >
      {banners.map((b) => (
        <BannerCard key={b.id} banner={b} width={width} onPress={action(b)} />
      ))}
    </ScrollView>
  );
}
