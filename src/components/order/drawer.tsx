import { router, useFocusEffect, usePathname } from 'expo-router';
import { useCallback, useEffect, type ReactNode } from 'react';
import { Animated, BackHandler, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme';

/** Quanto da tela inteira (com o menu lateral) o carrinho ocupa. */
const SHARE = 0.8;
const MS = 240;

export const useOrderDrawerWidth = () => Math.round(useWindowDimensions().width * SHARE);

// 0 = fora da tela, 1 = aberto. Fica fora do componente porque o fundo escuro também cobre o menu lateral,
// que é de outra parte da tela e precisa acompanhar.
const progress = new Animated.Value(0);
let closing = false;

/** Desliza de volta para a direita e só então sai da rota. */
export function closeOrder() {
  if (closing) return;
  closing = true;
  Animated.timing(progress, { toValue: 0, duration: MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
    ({ finished }) => {
      if (!finished) return;
      if (router.canGoBack()) router.back();
      else router.replace('/cardapio');
    },
  );
}

function Scrim() {
  const { colors } = useTheme();
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
      <Pressable accessible={false} testID="order-scrim" onPress={closeOrder} style={{ flex: 1, backgroundColor: colors.overlay }} />
    </Animated.View>
  );
}

/** O fundo escuro na parte do menu lateral. */
export function SidebarScrim() {
  return usePathname() === '/revisar' ? <Scrim /> : null;
}

/** Painel que entra pela direita, por cima da tela em que o cliente estava. Fecha no fundo escuro ou no voltar. */
export function OrderDrawer({ children }: { children: ReactNode }) {
  const { colors, shadows } = useTheme();
  const width = useOrderDrawerWidth();

  useEffect(() => {
    closing = false;
    Animated.timing(progress, { toValue: 1, duration: MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    return () => {
      // Saiu por outro caminho (pedido enviado, aparelho revogado): a próxima abertura começa do zero.
      progress.stopAnimation();
      progress.setValue(0);
      closing = false;
    };
  }, []);

  // Só com o painel na frente: editando um item, o voltar é da tela do produto.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        closeOrder();
        return true;
      });
      return () => back.remove();
    }, []),
  );

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] });
  return (
    // Um toque durante a saída (em "Enviar pedido", por exemplo) não vale.
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => closing}>
      <Scrim />
      <Animated.View
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width,
          backgroundColor: colors.bgPage,
          boxShadow: shadows.raised,
          transform: [{ translateX }],
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
