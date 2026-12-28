import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DEFAULT_PORT } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { Button } from '@/components/button';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { PairingError, useConnection } from '@/connection/connection-provider';
import { spacing, useTheme } from '@/theme';

const digits = (v: string) => v.replace(/\D/g, '');

/** Só em desenvolvimento: pareia digitando host, porta e código, sem conferir o centralId do QR. */
export function PareamentoManual() {
  const { colors } = useTheme();
  const { pairManually } = useConnection();
  const [host, setHost] = useState('');
  const [port, setPort] = useState(String(DEFAULT_PORT));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async () => {
    const p = Number(port);
    if (!host.trim() || !Number.isInteger(p) || p <= 0 || p > 65535 || !code.trim()) {
      setError('Preencha o endereço, a porta e o código.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await pairManually({ host: host.trim(), port: p }, code.trim());
    } catch (e) {
      setError(e instanceof PairingError ? e.message : errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <SetupLayout
      title="Parear digitando"
      description="Só em desenvolvimento. Use os dados que o PDV mostra junto com o QR."
      footer={<Button variant="secondary" title="Voltar" onPress={() => router.back()} />}
    >
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
        <TextField
          label="Endereço do PDV"
          value={host}
          onChangeText={setHost}
          placeholder="Ex.: 192.168.0.10"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
        />
        <View style={{ flexDirection: 'row', gap: spacing.xl }}>
          <View style={{ flex: 1 }}>
            <TextField label="Porta" value={port} onChangeText={(v) => setPort(digits(v))} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Código" value={code} onChangeText={(v) => setCode(digits(v))} keyboardType="number-pad" />
          </View>
        </View>
        {error ? (
          <ThemedText accessibilityLiveRegion="polite" variant="body" style={{ color: colors.danger700 }}>
            {error}
          </ThemedText>
        ) : null}
        <Button size="lg" title="Parear" loading={busy} onPress={submit} />
      </View>
    </SetupLayout>
  );
}
