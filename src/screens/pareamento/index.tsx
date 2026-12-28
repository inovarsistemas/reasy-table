import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, useWindowDimensions, View } from 'react-native';

import { parsePairingQr } from '@/api/pairing';
import type { PairingQr } from '@/api/types';
import { Button } from '@/components/button';
import { SetupLayout } from '@/components/setup-layout';
import { TableForm } from '@/components/table-form';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { radius, spacing, useTheme } from '@/theme';

import { isKioskOwner } from '../../../modules/kiosk';

type Phase = { kind: 'scanning' } | { kind: 'table'; qr: PairingQr } | { kind: 'invalid' };

/** Lê o QR que o PDV mostra em "Parear aparelho" e pergunta a mesa onde o tablet fica. */
export function Pareamento() {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { pairWithQr, supportHash } = useConnection();
  const [owner] = useState(isKioskOwner);
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ kind: 'scanning' });
  // Tablet preso no suporte costuma só alcançar o QR com a câmera da frente.
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const busy = useRef(false);

  const onScanned = ({ data }: BarcodeScanningResult) => {
    if (busy.current) return;
    busy.current = true;
    const qr = parsePairingQr(data);
    setPhase(qr ? { kind: 'table', qr } : { kind: 'invalid' });
  };

  const scanAgain = () => {
    busy.current = false;
    setPhase({ kind: 'scanning' });
  };

  if (phase.kind === 'table') {
    return (
      <SetupLayout
        key="mesa"
        title="Em qual mesa este tablet fica?"
        description="Os pedidos feitos aqui vão para essa mesa. Para trocar depois, é preciso a senha da Inovar."
        footer={<Button variant="secondary" icon="qrcode" title="Ler outro QR" onPress={scanAgain} />}
      >
        {/* Pareou: as rotas protegidas trocam esta tela pelo descanso. */}
        <TableForm submitLabel="Parear" onSubmit={(table) => pairWithQr(phase.qr, table)} />
      </SetupLayout>
    );
  }

  const size = Math.max(200, Math.min(420, height - 200));
  return (
    <SetupLayout
      key="qr"
      title="Parear com o PDV"
      description='No Reasy, abra Configurações, Apps Externos, "Parear aparelho" e escolha Autoatendimento. Depois aponte a câmera para o QR.'
      footer={
        <>
          {/* O PDV revogou o tablet e ele segue travado: a equipe ainda precisa conseguir sair. */}
          {owner && supportHash ? (
            <Button variant="secondary" title="Sair do app" onPress={() => router.push('/pareamento/sair')} />
          ) : null}
          {__DEV__ ? (
            <Button variant="secondary" title="Digitar dados (dev)" onPress={() => router.push('/pareamento/manual')} />
          ) : null}
        </>
      }
    >
      <View style={{ alignSelf: 'center', width: size, gap: spacing.x4 }}>
        {permission?.granted ? (
          <View
            style={{
              height: size,
              borderRadius: radius.xl,
              borderCurve: 'continuous',
              overflow: 'hidden',
              backgroundColor: colors.camera,
            }}
          >
            <CameraView
              style={StyleSheet.absoluteFill}
              facing={facing}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={phase.kind === 'scanning' ? onScanned : undefined}
            />
          </View>
        ) : null}
        {!permission ? (
          <ActivityIndicator color={colors.action} />
        ) : !permission.granted ? (
          <>
            <ThemedText variant="body">A câmera é usada só para ler o QR de pareamento. Nada é gravado.</ThemedText>
            {permission.canAskAgain ? (
              <Button title="Permitir câmera" icon="qrcode" onPress={requestPermission} />
            ) : (
              <Button title="Abrir configurações" onPress={() => Linking.openSettings()} />
            )}
          </>
        ) : phase.kind === 'invalid' ? (
          <>
            <ThemedText accessibilityLiveRegion="polite" variant="body" style={{ color: colors.danger700 }}>
              {'Esse QR não é de pareamento. Abra "Parear aparelho" no Reasy.'}
            </ThemedText>
            <Button title="Ler outro QR" icon="qrcode" onPress={scanAgain} />
          </>
        ) : (
          <Button
            variant="secondary"
            title={facing === 'back' ? 'Usar a câmera da frente' : 'Usar a câmera de trás'}
            onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
          />
        )}
      </View>
    </SetupLayout>
  );
}
