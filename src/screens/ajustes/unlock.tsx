import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { useConnection } from '@/connection/connection-provider';
import { checkSupportPassword } from '@/support/password';
import { spacing } from '@/theme';

/** Pede a senha da Inovar. É conferida no aparelho, então abre também com o PDV fora do ar. */
export function Unlock({
  title = 'Ajustes do tablet',
  action = 'Abrir ajustes',
  onUnlock,
  onClose,
}: {
  title?: string;
  action?: string;
  onUnlock: () => void;
  onClose: () => void;
}) {
  const { supportHash } = useConnection();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [lockedUntil, setLockedUntil] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setTimeout(() => {
      setLockedUntil(0);
      setError(undefined);
    }, lockedUntil - Date.now());
    return () => clearTimeout(timer);
  }, [lockedUntil]);

  const enter = async () => {
    if (busy || lockedUntil || !supportHash) return;
    if (!password) return setError('Digite a senha.');
    setBusy(true);
    try {
      const result = await checkSupportPassword(supportHash, password);
      if (result.ok) return onUnlock();
      setPassword('');
      setLockedUntil(result.lockedUntil);
      setError(result.lockedUntil ? 'Muitas tentativas. Espere 1 minuto.' : 'Senha errada.');
    } catch {
      setError('Não foi possível conferir a senha. Tente de novo.');
    }
    setBusy(false);
  };

  return (
    <SetupLayout
      title={title}
      description="Área da equipe Inovar."
      footer={<Button variant="secondary" title="Voltar" onPress={onClose} />}
    >
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
        <TextField
          label="Senha da Inovar"
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (!lockedUntil) setError(undefined);
          }}
          secureTextEntry
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={enter}
          error={error}
        />
        <Button size="lg" title={action} loading={busy} disabled={lockedUntil > 0} onPress={enter} />
      </View>
    </SetupLayout>
  );
}
