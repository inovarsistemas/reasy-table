import { useLocalSearchParams } from 'expo-router';

import { parseComandaQr } from '@/comanda/qr';
import { OrderDrawer } from '@/components/order/drawer';
import { Conta } from '@/screens/conta';

export default function ContaRoute() {
  const { comanda } = useLocalSearchParams<{ comanda?: string }>();
  return (
    <OrderDrawer>
      <Conta initialComanda={comanda ? parseComandaQr(comanda) : null} />
    </OrderDrawer>
  );
}
