import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { spacing } from '@/theme';

import { Button } from './button';
import { TextField } from './text-field';

/** Pergunta o número da mesa. O PDV confere se ela existe; recusada, o motivo aparece aqui e dá para corrigir. */
export function TableForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: number;
  submitLabel: string;
  onSubmit: (tableNumber: number) => Promise<void>;
}) {
  const [text, setText] = useState(initial ? String(initial) : '');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const n = Number(text);
    if (!Number.isInteger(n) || n < 1) return setError('Digite o número da mesa.');
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit(n);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.x4 }}>
      <TextField
        label="Número da mesa"
        value={text}
        onChangeText={(v) => {
          setText(v.replace(/\D/g, ''));
          setError(undefined);
        }}
        keyboardType="number-pad"
        maxLength={5}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submit}
        error={error}
      />
      <Button size="lg" title={submitLabel} loading={busy} onPress={submit} />
    </View>
  );
}
