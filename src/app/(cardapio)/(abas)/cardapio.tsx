import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Cardapio } from '@/screens/cardapio';

export default function CardapioRoute() {
  const { grupo } = useLocalSearchParams<{ grupo?: string }>();
  // O menu lateral abre a aba sem dizer o grupo: fica o último escolhido.
  const [group, setGroup] = useState(grupo ?? '');
  if (grupo !== undefined && grupo !== group) setGroup(grupo);
  return <Cardapio group={group} onPick={(g) => router.setParams({ grupo: g })} />;
}
