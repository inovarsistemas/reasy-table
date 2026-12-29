import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { useConnection } from '@/connection/connection-provider';
import { checkPassword } from '@/support/password';
import { spacing, useTheme } from '@/theme';

/**
 * Pede a senha de um colaborador. Sem o PDV para conferir, abre com a senha da Inovar. As recusas daqui não passam pelo
 * tratamento central dos 401: um PDV que não aceite conferir no tablet não pode apagar o pareamento.
 */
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
  const { colors } = useTheme();
  const { pairing, status, supportHash } = useConnection();
  // Fora do ar não adianta esperar o PDV responder.
  const pdv = status === 'offline' || status === 'not-found' ? null : pairing;
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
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
    if (busy || lockedUntil) return;
    if (!password) return setError('Digite a senha.');
    setBusy(true);
    try {
      const result = await checkPassword(pdv, supportHash, password);
      if (result.ok) return onUnlock();
      setPassword('');
      setLockedUntil(result.lockedUntil);
      setError(
        result.lockedUntil
          ? 'Muitas tentativas. Espere 1 minuto.'
          : result.pdvError
            ? `O Reasy não conferiu a senha de colaborador. ${errorMessage(result.pdvError)} Por enquanto, use a senha da Inovar.`
            : 'Senha inválida',
      );
    } catch {
      setError('Não foi possível conferir a senha. Tente de novo.');
    }
    setBusy(false);
  };

  return (
    <SetupLayout
      title={title}
      description={
        pdv ? 'Área da equipe. Digite a sua senha de colaborador.' : 'Área da equipe. Sem conexão com o Reasy, use a senha da Inovar.'
      }
      footer={<Button variant="secondary" title="Voltar" onPress={onClose} />}
    >
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
        <TextField
          label={pdv ? 'Senha de colaborador' : 'Senha da Inovar'}
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (!lockedUntil) setError(undefined);
          }}
          secureTextEntry={!show}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          // O tablet fica com o cliente: o Android não deve oferecer para guardar a senha.
          autoComplete="off"
          importantForAutofill="no"
          returnKeyType="go"
          onSubmitEditing={enter}
          error={error}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={show ? 'Esconder senha' : 'Mostrar senha'}
              onPress={() => setShow((s) => !s)}
              style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name={show ? 'olho-fechado' : 'olho'} size={20} color={colors.ink700} />
            </Pressable>
          }
        />
        <Button size="lg" title={action} loading={busy} disabled={lockedUntil > 0} onPress={enter} />
      </View>
    </SetupLayout>
  );
}
