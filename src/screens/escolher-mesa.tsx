import { useState } from 'react';

import { Button } from '@/components/button';
import { NewPin } from '@/components/new-pin';
import { SetupLayout } from '@/components/setup-layout';
import { TablePicker } from '@/components/table-picker';
import { useTable } from '@/table/table-provider';

/** Primeira instalação: em que mesa o tablet fica e o PIN que protege os ajustes. */
export function EscolherMesa() {
  const { setUp } = useTable();
  const [picked, setPicked] = useState<number | null>(null);

  if (picked === null) {
    return (
      <SetupLayout
        key="mesa"
        title="Em qual mesa este tablet fica?"
        description="Os pedidos feitos aqui vão para essa mesa. Dá para trocar depois, nos ajustes."
      >
        <TablePicker onPick={setPicked} />
      </SetupLayout>
    );
  }
  return (
    <SetupLayout
      key="pin"
      title={`Mesa ${picked}`}
      description="Crie um PIN para o cliente não mexer nos ajustes. Para abrir os ajustes depois, segure o número da mesa por 2 segundos."
      footer={<Button variant="secondary" title="Escolher outra mesa" onPress={() => setPicked(null)} />}
    >
      {/* Salvou: as rotas protegidas trocam esta tela pelo descanso. */}
      <NewPin onDone={(pin) => setUp(picked, pin)} />
    </SetupLayout>
  );
}
