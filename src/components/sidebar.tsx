import { router, usePathname, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConnection } from '@/connection/connection-provider';
import { radius, spacing, useTheme } from '@/theme';
import { useWaiterCall } from '@/waiter/call';

import { Icon, type IconName } from './icon';
import { Logo } from './logo';
import { SidebarScrim } from './order/drawer';
import { SettingsHold } from './settings-hold';
import { ThemedText } from './themed-text';

// Mais entra aqui junto com a tela dele.
const ITEMS: { href: Href & string; label: string; icon: IconName; also?: string[] }[] = [
  { href: '/inicio', label: 'Início', icon: 'casa', also: ['/enviado'] },
  { href: '/cardapio', label: 'Cardápio', icon: 'talheres', also: ['/produto/'] },
  { href: '/conta', label: 'Conta', icon: 'recibo' },
];

/** Menu lateral do cardápio, com o número da mesa no pé. */
export function Sidebar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const current = usePathname();
  // "Meu pedido" abre por cima: continua marcada a aba que está atrás.
  const [pathname, setPathname] = useState(current);
  if (current !== pathname && current !== '/revisar') setPathname(current);
  const { tableNumber } = useConnection();
  return (
    <View style={{ width: 96 + insets.left, paddingLeft: insets.left, backgroundColor: colors.bgDark }}>
      <View style={{ height: 96, alignItems: 'center', justifyContent: 'center' }}>
        <Logo height={24} />
      </View>
      <View style={{ flex: 1, gap: spacing.sm }}>
        {ITEMS.map((item) => {
          const on = pathname === item.href || !!item.also?.some((p) => pathname.startsWith(p));
          const color = on ? colors.bgDark : colors.onDarkSecondary;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              // As abas fecham o que estiver aberto por cima. A Conta abre por cima: Início e Cardápio seguem montados.
              onPress={() => (item.href === '/conta' ? router.navigate(item.href) : router.dismissTo(item.href))}
              style={({ pressed }) => ({
                height: 72,
                marginHorizontal: spacing.lg,
                borderRadius: radius.lg,
                borderCurve: 'continuous',
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.sm,
                backgroundColor: on ? colors.brand500 : pressed ? colors.darkHover : 'transparent',
              })}
            >
              <Icon name={item.icon} size={24} color={color} />
              <ThemedText variant="nav" style={{ color }}>
                {item.label}
              </ThemedText>
            </Pressable>
          );
        })}
        <WaiterButton />
      </View>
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
      <SidebarScrim />
    </View>
  );
}

/** Não é uma aba: abre as opções por cima da tela da vez. Fica desligado enquanto o PDV não responde. */
function WaiterButton() {
  const { colors } = useTheme();
  const { calling, choose } = useWaiterCall();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Chamar o garçom"
      accessibilityState={{ disabled: calling, busy: calling }}
      disabled={calling}
      onPress={() => void choose()}
      style={({ pressed }) => ({
        height: 72,
        marginHorizontal: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: pressed ? colors.darkHover : 'transparent',
      })}
    >
      {calling ? (
        <ActivityIndicator size={24} color={colors.onDarkSecondary} />
      ) : (
        <Icon name="notificacao" size={24} color={colors.onDarkSecondary} />
      )}
      <ThemedText variant="nav" style={{ color: colors.onDarkSecondary }}>
        Garçom
      </ThemedText>
    </Pressable>
  );
}
