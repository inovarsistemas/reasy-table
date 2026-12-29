import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { CartButton } from '@/components/order/cart-button';
import { useTheme } from '@/theme';

/** Início e Cardápio ficam montados: trocar de aba não perde a rolagem nem o grupo. Quem troca é o menu lateral. */
export default function AbasLayout() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bgPage } }}>
        <Tabs.Screen name="inicio" />
        <Tabs.Screen name="cardapio" />
      </Tabs>
      <CartButton />
    </View>
  );
}
