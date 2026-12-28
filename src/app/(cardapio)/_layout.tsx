import { Slot } from 'expo-router';
import { View } from 'react-native';

import { OfflineBanner } from '@/components/offline-banner';
import { Sidebar } from '@/components/sidebar';
import { useTheme } from '@/theme';

/** Moldura do cardápio: menu lateral fixo e a tela da vez ao lado. */
export default function CardapioLayout() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgPage }}>
      <Sidebar />
      <View style={{ flex: 1 }}>
        <OfflineBanner />
        <Slot />
      </View>
    </View>
  );
}
