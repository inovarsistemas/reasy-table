import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { OfflineBanner } from '@/components/offline-banner';
import { Sidebar } from '@/components/sidebar';
import { Produto } from '@/screens/produto';
import { ProductDialog } from '@/screens/produto/dialog';
import { closeProduct, useProductDialog } from '@/screens/produto/open';
import { useTheme } from '@/theme';

const drawer = {
  presentation: 'transparentModal',
  animation: 'none',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

/** Moldura do cardápio: menu lateral fixo, a tela da vez ao lado e a janela do produto por cima de tudo. */
export default function CardapioLayout() {
  const { colors } = useTheme();
  const open = useProductDialog();
  const Window = open?.asks ? Produto : ProductDialog;
  // Saiu do cardápio com a janela aberta (a sessão caiu, a mesa mudou): não reabre na volta.
  useEffect(() => closeProduct, []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <View
        importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
        style={{ flex: 1 }}
      >
        {/* Na largura toda: o cabeçalho e o menu lateral descem juntos. */}
        <OfflineBanner />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Sidebar />
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgPage } }}>
              {/* O carrinho, a conta e o garçom abrem por cima da tela da vez, que continua à vista. Quem anima é o OrderDrawer. */}
              <Stack.Screen name="revisar" options={drawer} />
              <Stack.Screen name="conta" options={drawer} />
              <Stack.Screen name="garcom" options={drawer} />
            </Stack>
          </View>
        </View>
      </View>
      {open ? <Window key={`${open.product.id}:${open.line?.id ?? ''}`} {...open} /> : null}
    </View>
  );
}
