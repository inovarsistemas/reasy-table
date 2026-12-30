import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConnection } from '@/connection/connection-provider';
import { categoryOf, useMenu } from '@/data/menu';
import { useDeviceSettingsQuery } from '@/data/settings';
import { hasInfo } from '@/screens/mais/hours';
import { radius, spacing, useTheme } from '@/theme';
import { fitWord } from '@/utils/fit';

import { Brand } from './brand';
import { Icon } from './icon';
import { LucideIcon } from './lucide';
import { isDrawerRoute, SidebarScrim } from './order/drawer';
import { Logo } from './logo';
import { SettingsHold } from './settings-hold';
import { ThemedText } from './themed-text';

const SIDEBAR_WIDTH = 136;

/** Letras de uma palavra que cabem na largura do item. */
const WORD_MAX = 11;

type Item = { key: string; label: string; icon: (color: string) => ReactNode; on: boolean; open: () => void };

function NavItem({ label, icon, on, open }: Omit<Item, 'key'>) {
  const { colors, textStyles } = useTheme();
  const color = colors.onAction;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      onPress={open}
      style={({ pressed }) => ({
        minHeight: 76,
        paddingVertical: spacing.sm,
        marginHorizontal: spacing.sm,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: on ? colors.brand500 : pressed ? colors.darkHover : 'transparent',
      })}
    >
      {icon(color)}
      <ThemedText variant="nav" style={{ color, fontSize: fitWord(label, textStyles.nav.fontSize, WORD_MAX), textAlign: 'center' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Menu lateral: Início e as categorias do restaurante (sem elas, só Cardápio) e Mais, com o número da mesa no pé. */
export function Sidebar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { grupo = '' } = useGlobalSearchParams<{ grupo?: string }>();
  // O carrinho e a conta abrem por cima: continua marcado o que está atrás.
  const [place, setPlace] = useState({ pathname, grupo });
  if ((pathname !== place.pathname || grupo !== place.grupo) && !isDrawerRoute(pathname)) setPlace({ pathname, grupo });
  const menu = useMenu();
  const more = hasInfo(useDeviceSettingsQuery().data);
  const inMenu = place.pathname === '/cardapio' || place.pathname.startsWith('/produto/');
  // O produto aberto leva o grupo dele, então marca a categoria certa também.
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
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.sm }}>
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
