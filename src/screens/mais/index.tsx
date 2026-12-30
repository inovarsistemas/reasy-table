import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { IconTile } from '@/components/icon-tile';
import { TopBar } from '@/components/order/top-bar';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useDeviceImage, useDeviceSettingsQuery } from '@/data/settings';
import { radius, spacing, useTheme } from '@/theme';

import { hoursLines, openUntil } from './hours';

/** A tela pode ficar aberta: o "Aberta até" acompanha o relógio. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function InfoCard({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <Card style={{ flex: 1, padding: spacing.x4, gap: spacing.xl }}>
      <View style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.x3 }}>{header}</View>
      <View style={{ gap: spacing.sm }}>{children}</View>
    </Card>
  );
}

function Row({ label, value, selectable }: { label: string; value: string; selectable?: boolean }) {
  return (
    <View accessible style={{ flexDirection: 'row', gap: spacing.x3 }}>
      <ThemedText variant="bodySecondary" style={{ width: 160 }}>
        {label}
      </ThemedText>
      <ThemedText variant="label" selectable={selectable} style={{ flex: 1 }}>
        {value}
      </ThemedText>
    </View>
  );
}

/** A logo num círculo escuro: ela é feita para o fundo do cabeçalho e pode ter partes brancas. */
function StoreLogo() {
  const { colors } = useTheme();
  const { data } = useDeviceImage(useDeviceSettingsQuery().data?.logoImageId ?? null);
  if (data?.status !== 'ready') return null;
  return (
    <View
      style={{
        width: 64,
        height: 64,
        borderRadius: radius.full,
        backgroundColor: colors.bgDark,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image source={{ uri: data.uri }} autoplay={false} contentFit="contain" style={{ width: 44, height: 44 }} aria-hidden />
    </View>
  );
}

/** Informações do restaurante que não são do pedido: horário de atendimento e Wi-Fi. */
export function Mais() {
  const { colors } = useTheme();
  const { storeName } = useConnection();
  const settings = useDeviceSettingsQuery().data;
  const now = useNow();
  const hours = settings?.openingHours ?? [];
  const until = openUntil(hours, now);
  const wifi = settings?.wifi;
  return (
    <View style={{ flex: 1 }}>
      <TopBar>
        <ThemedText variant="pageTitle" accessibilityRole="header" style={{ marginLeft: spacing.x4, color: colors.onDark }}>
          Mais
        </ThemedText>
      </TopBar>
      <ScrollView contentContainerStyle={{ padding: spacing.x5 }}>
        <View style={{ flexDirection: 'row', gap: spacing.x3 }}>
          <InfoCard
            header={
              <>
                <StoreLogo />
                <View style={{ flex: 1, alignItems: 'flex-start', gap: spacing.sm }}>
                  <ThemedText variant="groupTitle" accessibilityRole="header">
                    {storeName}
                  </ThemedText>
                  {until ? <Badge tone="success" label={`Aberta até ${until}`} /> : null}
                </View>
              </>
            }
          >
            {hours.length ? (
              hoursLines(hours).map((l) => <Row key={l.days} label={l.days} value={l.times} />)
            ) : (
              <ThemedText variant="bodySecondary">Pergunte o horário de atendimento ao garçom.</ThemedText>
            )}
          </InfoCard>
          {wifi ? (
            <InfoCard
              header={
                <>
                  <IconTile icon="wifi" tone="brand" size={44} iconSize={22} />
                  <ThemedText variant="groupTitle" accessibilityRole="header">
                    Wi-Fi para clientes
                  </ThemedText>
                </>
              }
            >
              <Row label="Rede" value={wifi.name} />
              <Row label="Senha" value={wifi.password || 'Rede sem senha'} />
            </InfoCard>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
