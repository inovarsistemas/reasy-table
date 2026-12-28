import { useState } from 'react';

import { PinPad } from './pin-pad';

/** Cria um PIN: digita e repete. */
export function NewPin({ onDone }: { onDone: (pin: string) => Promise<void> }) {
  const [first, setFirst] = useState<string | null>(null);
  const [message, setMessage] = useState<string>();
  const [saving, setSaving] = useState(false);

  const complete = async (pin: string) => {
    if (first === null) {
      setFirst(pin);
      setMessage(undefined);
      return;
    }
    if (pin !== first) {
      setFirst(null);
      setMessage('Os dois não são iguais. Comece de novo.');
      return;
    }
    setSaving(true);
    try {
      await onDone(pin);
    } catch {
      setFirst(null);
      setMessage('Não foi possível salvar. Tente de novo.');
      setSaving(false);
    }
  };

  return (
    <PinPad
      title={first === null ? 'Crie um PIN de 4 números' : 'Repita o PIN'}
      message={message}
      disabled={saving}
      onComplete={complete}
    />
  );
}
