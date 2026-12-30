import { router, useFocusEffect, usePathname, type Href } from 'expo-router';
import { useCallback, useEffect, type ReactNode } from 'react';
import { Animated, BackHandler, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

/** As rotas que abrem neste painel, por cima da tela da vez. */
const ROUTES = ['/revisar', '/conta', '/garcom'];
export const isDrawerRoute = (pathname: string) => ROUTES.includes(pathname);

/** Largura do menu lateral, sem a área segura. */
export const SIDEBAR_WIDTH = 136;
const MS = 240;

/** O painel vai da borda direita da tela até o menu lateral. */
export const useOrderDrawerWidth = () => useWindowDimensions().width - SIDEBAR_WIDTH - useSafeAreaInsets().left;

// 0 = fora da tela, 1 = aberto. Fica fora do componente porque o fundo escuro também cobre o menu lateral,
// que é de outra parte da tela e precisa acompanhar.
const progress = new Animated.Value(0);
let closing = false;
// Com um painel aberto por cima de outro, o de baixo continua montado.
let mounted = 0;
let openedAt = 0;

/** Dois toques seguidos, em Conta e no carrinho, não abrem um painel sobre o outro. */
export function openDrawer(href: Href) {
  const now = Date.now();
  if (Math.abs(now - openedAt) < MS * 2) return;
  openedAt = now;
  router.navigate(href);
}

/** Desliza de volta para a direita e só então sai da rota: para a tela de trás ou, com `to`, para outra. */
export function closeOrder(to?: Href) {
  if (closing) return;
  closing = true;
  Animated.timing(progress, { toValue: 0, duration: MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
    ({ finished }) => {
      if (!finished) return;
      if (to) router.dismissTo(to);
      else if (router.canGoBack()) router.back();
      else router.replace('/cardapio');
    },
  );
}

function Scrim() {
  const { colors } = useTheme();
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
      <Pressable accessible={false} testID="order-scrim" onPress={() => closeOrder()} style={{ flex: 1, backgroundColor: colors.overlay }} />
    </Animated.View>
  );
}

/** O fundo escuro na parte do menu lateral. */
export function SidebarScrim() {
  return isDrawerRoute(usePathname()) ? <Scrim /> : null;
}

/** Painel que entra pela direita, por cima da tela em que o cliente estava. Fecha no fundo escuro ou no voltar. */
export function OrderDrawer({ children }: { children: ReactNode }) {
  const { colors, shadows } = useTheme();
  const width = useOrderDrawerWidth();

  useEffect(() => {
    closing = false;
    mounted += 1;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    return () => {
      // Saiu por outro caminho (menu lateral, aparelho revogado): a próxima abertura começa do zero.
      // Se há outro painel embaixo, ele volta a aparecer aberto.
      mounted -= 1;
      progress.stopAnimation();
      progress.setValue(mounted ? 1 : 0);
      closing = false;
    };
  }, []);

  // Só com o painel na frente: editando um item, o voltar é da janela do produto.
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
