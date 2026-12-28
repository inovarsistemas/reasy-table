import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { errorMessage, isApiError } from '@/api/errors';
import { listCollaborators, loginErrorMessage } from '@/api/session';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SelectField } from '@/components/select-field';
import { SetupLayout } from '@/components/setup-layout';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useSession } from '@/session/session-provider';
import { useTable } from '@/table/table-provider';
import { spacing, useTheme } from '@/theme';
import { firstName } from '@/utils/format';

export function Login() {
  const { pairing } = useConnection();
  // Pareou com outro PDV: recomeça sem o nome e a senha digitados para o anterior.
  return <LoginForm key={pairing?.deviceId} />;
}

function LoginForm() {
  const { colors } = useTheme();
  const { pairing, storeName } = useConnection();
  const { number } = useTable();
  const { lastCollaboratorId, signIn, handleAuthError } = useSession();

  const list = useQuery({
    queryKey: ['collaborators', pairing?.deviceId],
    queryFn: () => listCollaborators(pairing!, pairing!.deviceToken),
    enabled: !!pairing,
  });
  // device_invalid aqui leva de volta para o pareamento.
  useEffect(() => {
    if (list.error) handleAuthError(list.error);
  }, [list.error, handleAuthError]);

  const collaborators = list.data ?? [];
  const [pickedId, setPickedId] = useState<number | null>(null);
  // Até alguém escolher, vem marcado quem entrou por último neste tablet (se ainda estiver ativo).
  const selectedId = pickedId ?? lastCollaboratorId;
  const selected = collaborators.find((c) => c.id === selectedId) ?? null;

  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [pickError, setPickError] = useState<string>();
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const enter = async () => {
    if (sending) return;
    if (!selected) {
      setPickError('Escolha seu nome.');
      return;
    }
    if (!password) {
      setError('Digite sua senha.');
      passwordRef.current?.focus();
      return;
    }
    setSending(true);
    try {
      // Com a sessão criada, o Stack.Protected troca esta tela pela próxima.
      await signIn(selected.id, password);
    } catch (e) {
      setSending(false);
      if (isApiError(e, 'device_invalid')) return;
      setError(loginErrorMessage(e));
      if (isApiError(e, 'invalid_password')) {
        setPassword('');
        passwordRef.current?.focus();
      }
    }
  };

  return (
    <SetupLayout
      title="Entrar no PDV"
      description={
        (storeName ? `Pareado com ${storeName}. ` : '') +
        (number ? `Este tablet é da mesa ${number}. ` : '') +
        'Entre com um colaborador para o tablet conversar com o PDV.'
      }
      footer={
        <Button
          variant="secondary"
          title="Parear com outro PDV"
          icon="qrcode"
          disabled={sending}
          onPress={() => router.push('/trocar-pdv')}
        />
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
              setError(undefined);
            }}
            disabled={collaborators.length === 0}
            error={pickError}
            searchable
            searchPlaceholder="Buscar pelo nome"
            emptyText="Nenhum colaborador encontrado"
          />
          {list.isError && !isApiError(list.error, 'device_invalid') ? (
            <ListNotice
              text={`Não foi possível carregar os colaboradores. ${errorMessage(list.error)}`}
              loading={list.isFetching}
              onRetry={() => list.refetch()}
            />
          ) : list.isSuccess && collaborators.length === 0 ? (
            <ListNotice
              text="Nenhum colaborador ativo neste PDV. Ative o colaborador no ERP e tente de novo."
              loading={list.isFetching}
              onRetry={() => list.refetch()}
            />
          ) : null}
          <TextField
            ref={passwordRef}
            label="Senha"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setError(undefined);
            }}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={enter}
            error={error}
            trailing={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={show ? 'Esconder senha' : 'Mostrar senha'}
                accessibilityState={{ selected: show }}
                onPress={() => setShow((s) => !s)}
                style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name={show ? 'olho-fechado' : 'olho'} size={20} color={colors.ink700} />
              </Pressable>
            }
          />
          <Button
            size="lg"
            title={selected ? `Entrar como ${firstName(selected.name)}` : 'Entrar'}
            loading={sending}
            onPress={enter}
          />
      </View>
    </SetupLayout>
  );
}

/** Aviso abaixo do seletor quando a lista não veio ou veio vazia. */
function ListNotice({ text, loading, onRetry }: { text: string; loading: boolean; onRetry: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginTop: -spacing.md }}>
      <ThemedText variant="caption" accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.danger700 }}>
        {text}
      </ThemedText>
      <Button variant="secondary" size="sm" title="Tentar de novo" loading={loading} onPress={onRetry} />
    </View>
  );
}
