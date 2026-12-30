import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Logo } from '@/components/logo';
import { TopBar } from '@/components/order/top-bar';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useMenuOnly } from '@/data/queries';
import { useDeviceSettingsQuery } from '@/data/settings';
import { spacing, useTheme } from '@/theme';

import { Banners } from './banners';

const openGroup = (grupo: string) => router.navigate({ pathname: '/cardapio', params: { grupo } });

/** Restaurante sem banners: um convite no lugar deles, para o Início não ficar vazio. */
function Welcome() {
  const { colors } = useTheme();
  const menuOnly = useMenuOnly();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.x6, padding: spacing.x6 }}>
      <Logo variant="simbolo" height={160} color={colors.brand500} />
      <ThemedText variant="hero" style={{ textAlign: 'center' }}>
        {menuOnly ? 'Conheça o nosso cardápio.' : 'Peça direto da sua mesa.'}
      </ThemedText>
      <Button size="lg" title="Ver cardápio" onPress={() => openGroup('')} style={{ paddingHorizontal: spacing.x6 }} />
    </View>
  );
}

/** Começo do atendimento: os banners do restaurante em todo o espaço abaixo do cabeçalho. */
export function Inicio() {
  const { colors } = useTheme();
  const { storeName } = useConnection();
  const query = useDeviceSettingsQuery();
  const settings = query.data;
  return (
    <View style={{ flex: 1 }}>
      <TopBar>
        <ThemedText
          variant="pageTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={{ flexShrink: 1, marginLeft: spacing.x4, color: colors.onDark }}
        >
          {storeName}
        </ThemedText>
      </TopBar>
      {settings?.banners.length ? (
        <Banners banners={settings.banners} onGroup={openGroup} />
      ) : // Na primeira busca ainda não se sabe se há banners: espera, para o convite não piscar antes deles.
      settings !== undefined || query.error ? (
        <Welcome />
      ) : null}
    </View>
  );
}
