import { useEffect, useRef, useState } from 'react';
import { Modal, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { QrCamera, type Facing } from '@/components/qr-camera';
import { SetupLayout } from '@/components/setup-layout';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme';

import { parseComandaQr } from './qr';

/** Esquecida aberta, fecha sozinha. */
const AUTO_CLOSE_MS = 60_000;

// Tablet no suporte: o cliente mostra a comanda para a câmera da frente. Quem trocar não precisa trocar de novo.
let lastFacing: Facing = 'front';

/** Lê o QR da comanda em tela cheia e devolve o número dela, uma vez só. */
export function ComandaScanner({
  title,
  onRead,
  onClose,
}: {
  title: string;
  onRead: (comanda: number) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const [invalid, setInvalid] = useState(false);
  const done = useRef(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const timer = setTimeout(() => close.current(), AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, []);

  // A câmera avisa várias vezes por segundo: vale a primeira leitura boa.
  const onScanned = (data: string) => {
    if (done.current) return;
    const comanda = parseComandaQr(data);
    if (comanda === null) return setInvalid(true);
    done.current = true;
    onRead(comanda);
  };

  const size = Math.max(200, Math.min(420, height - 240));
  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SetupLayout
        title={title}
        description="Mostre o QR da sua comanda para a câmera."
        footer={<Button variant="secondary" title="Voltar" onPress={onClose} />}
      >
        <View style={{ alignSelf: 'center', width: size, gap: spacing.x4 }}>
          <QrCamera
            size={size}
            reason="A câmera é usada só para ler o QR da comanda. Nada é gravado."
            initialFacing={lastFacing}
            onFacingChange={(facing) => (lastFacing = facing)}
            onScanned={onScanned}
          />
          {invalid ? (
            <ThemedText accessibilityLiveRegion="polite" variant="body" style={{ color: colors.danger700 }}>
              Esse QR não é de uma comanda. Se precisar, chame o garçom.
            </ThemedText>
          ) : null}
        </View>
      </SetupLayout>
    </Modal>
  );
}
