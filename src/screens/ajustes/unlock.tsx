import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { loginErrorMessage } from '@/api/session';
import { Button } from '@/components/button';
import { PinPad } from '@/components/pin-pad';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { useSession } from '@/session/session-provider';
import { useTable } from '@/table/table-provider';
import { spacing } from '@/theme';

/** Pede o PIN. Quem esqueceu entra com a senha do colaborador que está logado no tablet. */
export function Unlock({ onUnlock, onClose }: { onUnlock: () => void; onClose: () => void }) {
  const { collaborator } = useSession();
  const { unlock } = useTable();
  const [forgot, setForgot] = useState(false);
  const [message, setMessage] = useState<string>();
  const [lockedUntil, setLockedUntil] = useState(0);

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setTimeout(() => {
      setLockedUntil(0);
      setMessage(undefined);
    }, lockedUntil - Date.now());
    return () => clearTimeout(timer);
  }, [lockedUntil]);

  const complete = (pin: string) => {
    const result = unlock(pin);
    if (result.ok) return onUnlock();
    setLockedUntil(result.lockedUntil);
    setMessage(result.lockedUntil ? 'Muitas tentativas. Espere 1 minuto.' : 'PIN errado');
  };

  return (
    <SetupLayout
      title="Ajustes do tablet"
      description="Área da equipe do restaurante."
      footer={
        <View style={{ gap: spacing.lg }}>
          {collaborator ? (
            <Button
              variant="secondary"
              title={forgot ? 'Usar o PIN' : 'Esqueci o PIN'}
              onPress={() => setForgot(!forgot)}
            />
          ) : null}
          <Button title="Voltar" onPress={onClose} />
        </View>
      }
    >
      {forgot && collaborator ? (
        <PasswordUnlock id={collaborator.id} name={collaborator.name} onUnlock={onUnlock} />
      ) : (
        <PinPad title="Digite o PIN" message={message} disabled={lockedUntil > 0} onComplete={complete} />
      )}
    </SetupLayout>
  );
}

function PasswordUnlock({ id, name, onUnlock }: { id: number; name: string; onUnlock: () => void }) {
  const { signIn } = useSession();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const enter = async () => {
    if (busy) return;
    if (!password) return setError('Digite a senha.');
    setBusy(true);
    try {
      // O PDV confere a senha; dando certo, a sessão do tablet é renovada com o mesmo colaborador.
      await signIn(id, password);
      onUnlock();
    } catch (e) {
      setPassword('');
      setError(loginErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
      <TextField
        label={`Senha de ${name}`}
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError(undefined);
        }}
        secureTextEntry
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={enter}
        error={error}
      />
      <Button size="lg" title="Abrir ajustes" loading={busy} onPress={enter} />
    </View>
  );
}
