import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { NoticeScreen } from '@/components/notice-screen';
import { useConnection } from '@/connection/connection-provider';
import { useTable } from '@/table/table-provider';

function useRetry() {
  const { retry } = useConnection();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    run: async () => {
      setBusy(true);
      try {
        await retry();
      } finally {
        setBusy(false);
      }
    },
  };
}

/** Com a mesa já escolhida, quem está na frente é o cliente: mexer no pareamento passa pelo PIN. */
function SettingsOrPairing() {
  const { forgetPdv } = useConnection();
  const { status } = useTable();
  if (status === 'set') return <Button variant="secondary" title="Ajustes do tablet" onPress={() => router.push('/ajustes')} />;
  return (
    <Button
      variant="secondary"
      icon="qrcode"
      title="Parear de novo"
      onPress={async () => {
        const ok = await dialog.confirm({
          title: 'Parear de novo?',
          message: 'O pareamento atual será apagado e você vai precisar de um QR novo do PDV.',
          confirmLabel: 'Parear de novo',
          icon: 'qrcode',
          destructive: true,
        });
        if (ok) await forgetPdv();
      }}
    />
  );
}

/** §6: o PDV não respondeu no último endereço salvo. */
export function PdvNaoEncontrado() {
  const { storeName } = useConnection();
  const { busy, run } = useRetry();
  return (
    <NoticeScreen
      icon="wifi-off"
      title="PDV não encontrado"
      description={`Confira se o tablet está no Wi-Fi do restaurante e se o PDV${storeName ? ` de ${storeName}` : ''} está ligado. O app tenta de novo sozinho.`}
    >
      <Button title="Tentar de novo" loading={busy} onPress={run} />
      <SettingsOrPairing />
    </NoticeScreen>
  );
}

/** §5: foodEnabled = false. */
export function FoodDesligado() {
  const { busy, run } = useRetry();
  return (
    <NoticeScreen
      icon="alerta"
      title="Food desligado no PDV"
      description="O módulo Food está desligado no PDV. Peça para ligar no caixa. O app tenta de novo sozinho."
    >
      <Button title="Tentar de novo" loading={busy} onPress={run} />
      <SettingsOrPairing />
    </NoticeScreen>
  );
}
