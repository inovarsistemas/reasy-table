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
  const open = useProductDialog();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <View
        importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
        style={{ flex: 1, flexDirection: 'row' }}
      >
        <Sidebar />
        <View style={{ flex: 1 }}>
          <OfflineBanner />
          <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgPage } }}>
            {/* "Meu pedido" abre por cima da tela da vez, que continua à vista. Quem anima é o OrderDrawer. */}
            <Stack.Screen
              name="revisar"
              options={{
                presentation: 'transparentModal',
                animation: 'none',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
          </Stack>
        </View>
      </View>
      {open ? <ProductDialog key={`${open.product.id}:${open.line?.id ?? ''}`} {...open} /> : null}
    </View>
  );
}
