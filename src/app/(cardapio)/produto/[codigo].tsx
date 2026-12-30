import { useLocalSearchParams } from 'expo-router';

import { Produto } from '@/screens/produto';

export default function ProdutoRoute() {
  const p = useLocalSearchParams<{ codigo: string; nome: string; preco: string; grupo: string; linha?: string; sugerido?: string }>();
  return (
    <Produto
      product={{ id: Number(p.codigo), name: p.nome, price: Number(p.preco), groupName: p.grupo }}
      lineId={p.linha}
      fromSuggestion={!!p.sugerido}
    />
  );
}
