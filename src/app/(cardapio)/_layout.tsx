import { Stack } from 'expo-router';
import { View } from 'react-native';

import { OfflineBanner } from '@/components/offline-banner';
import { Sidebar } from '@/components/sidebar';
import { ProductDialog } from '@/screens/produto/dialog';
import { useProductDialog } from '@/screens/produto/open';
import { useTheme } from '@/theme';

/** Moldura do cardápio: menu lateral fixo, a tela da vez ao lado e a janela do produto por cima de tudo. */
export default function CardapioLayout() {
  const { colors } = useTheme();
  const product = useProductDialog();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <View
        importantForAccessibility={product ? 'no-hide-descendants' : 'auto'}
        style={{ flex: 1, flexDirection: 'row' }}
      >
        <Sidebar />
        <View style={{ flex: 1 }}>
          <OfflineBanner />
          <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgPage } }} />
        </View>
      </View>
      {product ? <ProductDialog key={product.id} product={product} /> : null}
    </View>
  );
}
