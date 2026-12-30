import { View } from 'react-native';

import { useMenuOnly } from '@/data/queries';
import { useTheme } from '@/theme';

import { CartButton } from './cart-button';
import { openDrawer } from './drawer';
import { HeaderAction } from './header-action';

/**
 * Carrinho, garçom e conta numa barra só, da altura do cabeçalho, no canto de todas as telas do cardápio. Abrem um painel
 * por cima da tela. Somem quando a loja não aceita pedido pelo tablet.
 */
export function TopActions() {
  const { colors } = useTheme();
  if (useMenuOnly()) return null;
  const divider = <View style={{ width: 1, backgroundColor: colors.onAction, opacity: 0.4 }} />;
  return (
    <View style={{ alignSelf: 'stretch', flexDirection: 'row', backgroundColor: colors.action }}>
      <CartButton />
      {divider}
      <HeaderAction icon="concierge-bell" lines={['Chamar', 'garçom']} onPress={() => openDrawer('/garcom')} />
      {divider}
      <HeaderAction icon="wallet" lines={['Minha', 'conta']} onPress={() => openDrawer('/conta')} />
    </View>
  );
}
