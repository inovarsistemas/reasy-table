import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { OrderBar, OrderPanel, useOrderPanelWidth } from '@/components/order/panel';
import { useTheme } from '@/theme';

/**
 * Início e Cardápio ficam montados: trocar de aba não perde a rolagem nem o grupo. Quem troca é o menu lateral.
 * "Meu pedido" fica ao lado dos dois.
 */
export default function AbasLayout() {
  const { colors } = useTheme();
  const wide = useOrderPanelWidth() > 0;
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
      <View style={{ flex: 1 }}>
        <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bgPage } }}>
          <Tabs.Screen name="inicio" />
          <Tabs.Screen name="cardapio" />
        </Tabs>
      </View>
      {wide ? <OrderPanel /> : <OrderBar />}
    </View>
  );
}
