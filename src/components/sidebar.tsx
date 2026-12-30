import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConnection } from '@/connection/connection-provider';
import { categoryOf, useMenu } from '@/data/menu';
import { useDeviceSettingsQuery } from '@/data/settings';
import { hasInfo } from '@/screens/mais/hours';
import { radius, spacing, useTheme } from '@/theme';

import { Brand } from './brand';
import { Icon } from './icon';
import { LucideIcon } from './lucide';
import { NavItem, type NavItemProps } from './nav-item';
import { isDrawerRoute, SidebarScrim } from './order/drawer';
import { Logo } from './logo';
import { SettingsHold } from './settings-hold';
import { ThemedText } from './themed-text';

const SIDEBAR_WIDTH = 136;

type Item = NavItemProps & { key: string };

/** Menu lateral: Início e as categorias do restaurante (sem elas, só Cardápio) e Mais, com o número da mesa no pé. */
export function Sidebar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ grupo?: string }>();
  // O carrinho e a conta abrem por cima: continua marcado o que está atrás.
  const [place, setPlace] = useState({ pathname, grupo: params.grupo ?? '' });
  // Sem dizer o grupo, o cardápio abre no último escolhido: a marca também fica nele.
  const grupo = params.grupo ?? place.grupo;
  if ((pathname !== place.pathname || grupo !== place.grupo) && !isDrawerRoute(pathname)) setPlace({ pathname, grupo });
  const menu = useMenu();
  const more = hasInfo(useDeviceSettingsQuery().data);
  const inMenu = place.pathname === '/cardapio';
  const current = categoryOf(menu, place.grupo);
  // As abas fecham o que estiver aberto por cima.
  const items: Item[] = [
    {
      key: 'inicio',
      label: 'Início',
      icon: (color) => <Icon name="casa" size={24} color={color} />,
      on: place.pathname === '/inicio',
      open: () => router.dismissTo('/inicio'),
    },
    ...(menu.length
      ? menu.map((c) => ({
          key: c.key,
          label: c.name,
          icon: (color: string) => <LucideIcon name={c.icon} size={24} color={color} />,
          on: inMenu && c.key === current?.key,
          open: () => router.dismissTo({ pathname: '/cardapio', params: { grupo: c.entry } }),
        }))
      : [
          {
            key: 'cardapio',
            label: 'Cardápio',
            icon: (color: string) => <Icon name="talheres" size={24} color={color} />,
            on: inMenu,
            open: () => router.dismissTo('/cardapio'),
          },
        ]),
  ];
  const { tableNumber } = useConnection();
  return (
    <View style={{ width: SIDEBAR_WIDTH + insets.left, paddingLeft: insets.left, backgroundColor: colors.bgDark }}>
      {/* Continuação do cabeçalho: mesma altura e cor, para os dois parecerem uma peça só, com o menu embaixo. */}
      <Brand />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.lg }}>
        {items.map(({ key, ...item }) => (
          <NavItem key={key} {...item} />
        ))}
      </ScrollView>
      {/* Fora da rolagem: fica sempre à vista, logo acima da mesa. */}
      {more ? (
        <NavItem
          label="Mais"
          icon={(color) => <LucideIcon name="ellipsis" size={24} color={color} />}
          on={place.pathname === '/mais'}
          open={() => router.dismissTo('/mais')}
        />
      ) : null}
      <SettingsHold
        style={{
          margin: spacing.lg,
          paddingVertical: spacing.xl,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.darkBorder,
          alignItems: 'center',
        }}
      >
        <ThemedText variant="overline" style={{ color: colors.onDarkMuted }}>
          Mesa
        </ThemedText>
        <ThemedText variant="tileNumber" style={{ color: colors.onDark }}>
          {tableNumber}
        </ThemedText>
      </SettingsHold>
      <View style={{ alignItems: 'center', paddingTop: spacing.xs, paddingBottom: spacing.x3 }}>
        <Logo height={20} />
      </View>
      <SidebarScrim />
    </View>
  );
}
