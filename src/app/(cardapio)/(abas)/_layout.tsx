import { Tabs } from 'expo-router';

import { useTheme } from '@/theme';

/** Início, Cardápio e Mais ficam montados: trocar de aba não perde a rolagem nem o grupo. Quem troca é o menu lateral. */
export default function AbasLayout() {
  const { colors } = useTheme();
  return (
    <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bgPage } }}>
      <Tabs.Screen name="inicio" />
      <Tabs.Screen name="cardapio" />
      <Tabs.Screen name="mais" />
    </Tabs>
  );
}
