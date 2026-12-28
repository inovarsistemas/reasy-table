import { useLocalSearchParams } from 'expo-router';

import { parseComandaQr } from '@/comanda/qr';
import { Conta } from '@/screens/conta';

export default function ContaRoute() {
  const { comanda } = useLocalSearchParams<{ comanda?: string }>();
  return <Conta initialComanda={comanda ? parseComandaQr(comanda) : null} />;
}
