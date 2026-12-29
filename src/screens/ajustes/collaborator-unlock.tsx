import { useQuery } from '@tanstack/react-query';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { errorMessage, isApiError } from '@/api/errors';
import { listCollaborators, loginErrorMessage } from '@/api/session';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SelectField } from '@/components/select-field';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { Pairing } from '@/connection/credentials';
import { checkCollaboratorPassword } from '@/support/password';
import { spacing, useTheme } from '@/theme';

import { TOO_MANY_TRIES, useLockout } from './lockout';

/**
 * Pede o colaborador e a senha dele, como a entrada do app do garçom. Quem confere é o PDV: se ele não puder, aparece a
 * saída pela senha da Inovar. As recusas daqui não passam pelo tratamento central dos 401: um PDV que não aceite estas
 * rotas no tablet não pode apagar o pareamento.
 */
export function CollaboratorUnlock({
  pairing,
  onUnlock,
  onClose,
  onUseSupport,
}: {
  pairing: Pairing;
  onUnlock: () => void;
  onClose: () => void;
  onUseSupport: () => void;
}) {
  const { colors } = useTheme();
  const list = useQuery({
    queryKey: ['collaborators', pairing.deviceId],
    queryFn: () => listCollaborators(pairing, pairing.deviceToken),
    refetchOnMount: 'always',
  });
  const collaborators = list.data ?? [];
  const [pickedId, setPickedId] = useState<number | null>(null);
  const selected = collaborators.find((c) => c.id === pickedId) ?? null;

  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [pickError, setPickError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  /** O PDV respondeu, mas não conseguiu conferir a senha (sem internet, por exemplo). */
  const [cannotCheck, setCannotCheck] = useState(false);
  const { locked, lock } = useLockout(() => setError(undefined));
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const enter = async () => {
    if (busy || locked) return;
    if (!selected) return setPickError('Escolha seu nome.');
    if (!password) {
      setError('Digite sua senha.');
      passwordRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await checkCollaboratorPassword(pairing, selected.id, password);
      if (result.ok) return onUnlock();
      setPassword('');
      lock(result.lockedUntil);
      setError(result.lockedUntil ? TOO_MANY_TRIES : 'Senha inválida');
    } catch (e) {
      setCannotCheck(true);
      setError(isApiError(e, 'device_invalid') ? 'O Reasy não aceitou conferir a senha neste tablet.' : loginErrorMessage(e));
    }
    setBusy(false);
  };

  const empty = list.isSuccess && !collaborators.length;
  const listProblem = isApiError(list.error, 'device_invalid')
    ? 'O Reasy não liberou a lista de colaboradores para este tablet.'
    : list.isError && !list.data
      ? `Não foi possível carregar os colaboradores. ${errorMessage(list.error)}`
      : empty
        ? 'Nenhum colaborador ativo neste PDV. Ative o colaborador no ERP e tente de novo.'
        : null;

  return (
    <SetupLayout
      title="Ajustes do tablet"
      description="Área da equipe. Escolha seu nome e digite a sua senha de colaborador."
      footer={
        <>
          {listProblem || cannotCheck ? (
            <Button variant="secondary" title="Usar a senha da Inovar" onPress={onUseSupport} />
          ) : null}
          <Button variant="secondary" title="Voltar" onPress={onClose} />
        </>
      }
    >
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
        <SelectField
          label="Colaborador"
          placeholder={list.isPending ? 'Carregando colaboradores…' : 'Escolha seu nome'}
          options={collaborators.map((c) => ({ value: String(c.id), label: c.name }))}
          value={selected ? String(selected.id) : null}
          onChange={(v) => {
            setPickedId(Number(v));
            setPassword('');
            setPickError(undefined);
            if (!locked) setError(undefined);
          }}
          disabled={!collaborators.length}
          error={pickError}
          searchable
          searchPlaceholder="Buscar pelo nome"
          emptyText="Nenhum colaborador encontrado"
        />
        {listProblem ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginTop: -spacing.md }}>
            <ThemedText variant="caption" accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.danger700 }}>
              {listProblem}
            </ThemedText>
            <Button variant="secondary" size="sm" title="Tentar de novo" loading={list.isFetching} onPress={() => void list.refetch()} />
          </View>
        ) : null}
        <TextField
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (!locked) setError(undefined);
          }}
          secureTextEntry={!show}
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
        <Button size="lg" title="Abrir ajustes" loading={busy} disabled={locked} onPress={enter} />
      </View>
    </SetupLayout>
  );
}
