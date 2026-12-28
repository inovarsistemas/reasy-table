import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, useWindowDimensions, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { parsePairingQr } from '@/api/pairing';
import { Button } from '@/components/button';
import { SetupLayout } from '@/components/setup-layout';
import { ThemedText } from '@/components/themed-text';
import { PairingError, useConnection } from '@/connection/connection-provider';
import { radius, spacing, useTheme } from '@/theme';

type Phase = { kind: 'scanning' } | { kind: 'pairing' } | { kind: 'error'; message: string };

/**
 * §4: lê o QR que o PDV mostra em "Parear aparelho".
 * `onClose`: aberta com o tablet já pareado; mostra Cancelar e fecha ao terminar.
 */
export function Pareamento({ onClose }: { onClose?: () => void }) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { pairWithQr } = useConnection();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ kind: 'scanning' });
  // Tablet preso no suporte costuma só alcançar o QR com a câmera da frente.
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const busy = useRef(false);

  const onScanned = async ({ data }: BarcodeScanningResult) => {
    if (busy.current) return;
    busy.current = true;
    const qr = parsePairingQr(data);
    if (!qr) {
      setPhase({ kind: 'error', message: 'Esse QR não é de pareamento do PDV. Abra a tela "Parear aparelho" no PDV.' });
      return;
    }
    setPhase({ kind: 'pairing' });
    try {
      await pairWithQr(qr);
      onClose?.();
    } catch (e) {
      setPhase({ kind: 'error', message: e instanceof PairingError ? e.message : errorMessage(e) });
    }
  };

  const scanAgain = () => {
    busy.current = false;
    setPhase({ kind: 'scanning' });
  };

  const size = Math.max(200, Math.min(420, height - 200));
  return (
    <SetupLayout
      title="Parear com o PDV"
      description='No PDV, abra o Food e toque em "Parear aparelho". Depois aponte a câmera para o QR que aparece na tela.'
      footer={
        phase.kind === 'pairing' ? null : onClose ? (
          <Button variant="secondary" title="Cancelar" onPress={onClose} />
        ) : __DEV__ ? (
          <Button variant="secondary" title="Digitar dados (dev)" onPress={() => router.push('/pareamento/manual')} />
        ) : null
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
        ) : phase.kind === 'pairing' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl, minHeight: 44 }}>
            <ActivityIndicator color={colors.action} />
            <ThemedText variant="body">Pareando com o PDV…</ThemedText>
          </View>
        ) : phase.kind === 'error' ? (
          <>
            <ThemedText accessibilityLiveRegion="polite" variant="body" style={{ color: colors.danger700 }}>
              {phase.message}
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
