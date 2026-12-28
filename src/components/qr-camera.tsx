import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

export type Facing = 'back' | 'front';

/** Câmera que lê QR, com o pedido de permissão e a troca entre a de trás e a da frente. */
export function QrCamera({
  size,
  reason,
  initialFacing,
  onFacingChange,
  onScanned,
}: {
  size: number;
  /** Por que o app pede a câmera. */
  reason: string;
  initialFacing: Facing;
  onFacingChange?: (facing: Facing) => void;
  onScanned: (data: string) => void;
}) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState(initialFacing);
  if (!permission) return <ActivityIndicator color={colors.action} />;
  if (!permission.granted) {
    return (
      <>
        <ThemedText variant="body">{reason}</ThemedText>
        {permission.canAskAgain ? (
          <Button title="Permitir câmera" icon="qrcode" onPress={requestPermission} />
        ) : (
          <Button title="Abrir configurações" onPress={() => Linking.openSettings()} />
        )}
      </>
    );
  }
  const other: Facing = facing === 'back' ? 'front' : 'back';
  return (
    <>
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
          onBarcodeScanned={({ data }) => onScanned(data)}
        />
      </View>
      <Button
        variant="secondary"
        title={other === 'front' ? 'Usar a câmera da frente' : 'Usar a câmera de trás'}
        onPress={() => {
          setFacing(other);
          onFacingChange?.(other);
        }}
      />
    </>
  );
}
