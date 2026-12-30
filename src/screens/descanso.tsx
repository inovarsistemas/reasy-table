import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Logo } from '@/components/logo';
import { OfflineBanner } from '@/components/offline-banner';
import { SettingsHold } from '@/components/settings-hold';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useDeviceModeQuery } from '@/data/queries';
import { useDeviceSettingsQuery } from '@/data/settings';
import { radius, spacing, useTheme } from '@/theme';
import { greeting } from '@/utils/greeting';

/** A tela fica horas aberta: a saudação acompanha o relógio. */
function useGreeting() {
  const [text, setText] = useState(() => greeting(new Date().getHours()));
  useEffect(() => {
    const id = setInterval(() => setText(greeting(new Date().getHours())), 60_000);
    return () => clearInterval(id);
  }, []);
  return text;
}

/** Tela de espera entre um cliente e outro. */
export function Descanso() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { storeName, tableNumber } = useConnection();
  const hello = useGreeting();
  const mode = useDeviceModeQuery();
  const settings = useDeviceSettingsQuery();
  const pad = height < 500 ? spacing.x5 : spacing.x7 + spacing.x3;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgDark }}>
      <OfflineBanner />
      <View style={{ flex: 1, flexDirection: 'row', overflow: 'hidden' }}>
        <View
          style={{
            flex: 1,
            paddingLeft: Math.max(insets.left, pad),
            paddingRight: pad,
            paddingVertical: pad,
            justifyContent: 'space-between',
            gap: spacing.x4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3 }}>
            <ThemedText variant="dialogTitle" numberOfLines={1} style={{ flexShrink: 1, color: colors.onDark }}>
              {storeName}
            </ThemedText>
            <SettingsHold
              style={{
                paddingHorizontal: spacing.x3,
                paddingVertical: spacing.md,
                borderRadius: radius.full,
                backgroundColor: colors.darkHover,
              }}
            >
              <ThemedText variant="label" style={{ color: colors.onDark }}>
                Mesa {tableNumber}
              </ThemedText>
            </SettingsHold>
          </View>
          <View style={{ gap: spacing.x6, alignItems: 'flex-start' }}>
            <ThemedText variant="hero" accessibilityRole="header" style={{ color: colors.onDark, maxWidth: 560 }}>
              {hello}. {mode.data === 'cardapio' ? 'Conheça o nosso cardápio.' : 'Peça direto da sua mesa.'}
            </ThemedText>
            <Button
              size="lg"
              title="Toque para começar"
              style={{ paddingHorizontal: spacing.x6 }}
              onPress={() => {
                // Começa um atendimento: a loja pode ter mudado a forma de trabalho ou o que cadastrou desde o último.
                void mode.refetch();
                void settings.refetch();
                router.push('/inicio');
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <ThemedText variant="caption" style={{ color: colors.onDarkMuted }}>
              Feito por
            </ThemedText>
            <Logo height={18} />
          </View>
        </View>
        {/* O design tem uma foto do restaurante aqui; a API ainda não manda, então fica a cloche da marca. */}
        {width >= 900 ? (
          <View
            style={{ width: width * 0.4, backgroundColor: colors.brand500, alignItems: 'center', justifyContent: 'center' }}
          >
            <Logo variant="simbolo" height={Math.min(260, height * 0.36)} color={colors.onDark} />
          </View>
        ) : null}
      </View>
    </View>
  );
}
