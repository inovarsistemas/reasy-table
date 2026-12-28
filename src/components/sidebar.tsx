import { router, usePathname, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTable } from '@/table/table-provider';
import { radius, spacing, useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Logo } from './logo';
import { SettingsHold } from './settings-hold';
import { ThemedText } from './themed-text';

// Conta e Mais entram aqui junto com as telas deles.
const ITEMS: { href: Href & string; label: string; icon: IconName; also?: string[] }[] = [
  { href: '/inicio', label: 'Início', icon: 'casa', also: ['/enviado'] },
  { href: '/cardapio', label: 'Cardápio', icon: 'talheres', also: ['/produto/', '/revisar'] },
];

/** Menu lateral do cardápio, com o número da mesa no pé. */
export function Sidebar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { number } = useTable();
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
              // Fecha o que estiver aberto por cima e troca de aba, sem empilhar outra.
              onPress={() => router.dismissTo(item.href)}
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
          {number}
        </ThemedText>
      </SettingsHold>
    </View>
  );
}
