import { OrderDrawer } from '@/components/order/drawer';
import { Conta } from '@/screens/conta';

export default function ContaRoute() {
  return (
    <OrderDrawer>
      <Conta />
    </OrderDrawer>
  );
}
