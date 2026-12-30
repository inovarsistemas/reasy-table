import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import type { Banner } from '@/api/types';
import { dialog } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useFindProduct } from '@/data/queries';
import { useDeviceImage } from '@/data/settings';
import { openProduct } from '@/screens/produto/open';
import { radius, spacing, useTheme } from '@/theme';

/** Tempo de cada banner na tela antes de passar sozinho para o próximo. */
export const ROTATE_MS = 8_000;

type Size = { width: number; height: number };

function BannerPage({ banner, size, onPress }: { banner: Banner; size: Size; onPress?: () => void }) {
  const { colors } = useTheme();
  const unavailable = banner.target?.available === false;
  const { data } = useDeviceImage(unavailable ? null : banner.imageId);
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={banner.description}
      onPress={onPress}
      style={[size, { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.bgSubtle }]}
    >
      {unavailable ? (
        <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.x6 }}>
          <Icon name="talheres" size={48} color={colors.ink700} />
          <ThemedText variant="pageTitle">Produto indisponível</ThemedText>
          <ThemedText variant="body" numberOfLines={2} style={{ textAlign: 'center' }}>
            {banner.description}
          </ThemedText>
        </View>
      ) : data?.status === 'ready' ? (
        <Image source={{ uri: data.uri }} autoplay={false} contentFit="cover" transition={150} style={StyleSheet.absoluteFill} />
      ) : (
        <ThemedText variant="pageTitle" numberOfLines={3} style={{ padding: spacing.x6, textAlign: 'center' }}>
          {banner.description}
        </ThemedText>
      )}
    </Pressable>
  );
}

/** Banners do restaurante, na ordem do cadastro: um por vez, no espaço todo. Passam sozinhos ou arrastando. */
export function Banners({ banners, onGroup }: { banners: Banner[]; onGroup: (name: string) => void }) {
  const { colors } = useTheme();
  const findProduct = useFindProduct();
  const scroll = useRef<ScrollViewInstance>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [page, setPage] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [opening, setOpening] = useState(false);
  const count = banners.length;
  const current = Math.min(page, count - 1);
  const width = size?.width ?? 0;

  useEffect(() => {
    if (count < 2 || !width || dragging) return;
    const id = setTimeout(() => scroll.current?.scrollTo({ x: ((current + 1) % count) * width, animated: true }), ROTATE_MS);
    return () => clearTimeout(id);
  }, [count, current, dragging, width]);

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
    <View
      testID="banners"
      style={{ flex: 1 }}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
    >
      {size ? (
        <ScrollView
          ref={scroll}
          testID="banners-paginas"
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => setPage(Math.max(0, Math.round(e.nativeEvent.contentOffset.x / size.width)))}
          onScrollBeginDrag={() => setDragging(true)}
          onScrollEndDrag={() => setDragging(false)}
        >
          {banners.map((b) => (
            <BannerPage key={b.id} banner={b} size={size} onPress={action(b)} />
          ))}
        </ScrollView>
      ) : null}
      {count > 1 ? (
        // Sobre uma faixa escura, para aparecer em qualquer imagem.
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: spacing.x4,
            alignSelf: 'center',
            flexDirection: 'row',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.full,
            backgroundColor: colors.overlay,
          }}
        >
          {banners.map((b, i) => (
            <View
              key={b.id}
              style={{
                width: i === current ? 24 : 8,
                height: 8,
                borderRadius: radius.full,
                backgroundColor: i === current ? colors.onAction : colors.onDarkMuted,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
