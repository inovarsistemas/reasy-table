import { Sora_400Regular } from '@expo-google-fonts/sora/400Regular';
import { Sora_500Medium } from '@expo-google-fonts/sora/500Medium';
import { Sora_600SemiBold } from '@expo-google-fonts/sora/600SemiBold';
import { Sora_700Bold } from '@expo-google-fonts/sora/700Bold';
import { Sora_800ExtraBold } from '@expo-google-fonts/sora/800ExtraBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { useKeepAwake } from 'expo-keep-awake';
import { NavigationBar } from 'expo-navigation-bar';
import { router, Stack, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { queryClient } from '@/api/query-client';
import { cart } from '@/cart/store';
import { ConnectionProvider, useConnection, type ConnectionStatus } from '@/connection/connection-provider';
import { useCatalogDay } from '@/data/catalog-day';
import { DialogHost } from '@/components/dialog';
import { ToastHost } from '@/components/toast';
import { useKioskLock } from '@/kiosk/use-kiosk-lock';
import { fontFamily, useTheme } from '@/theme';

// A splash fica até a fonte carregar e a primeira conferência do PDV terminar.
void SplashScreen.preventAutoHideAsync();

// Uma família com cinco faces: o fontWeight dos estilos escolhe a face.
const SORA = [
  {
    fontFamily,
    fontDefinitions: [
      { path: Sora_400Regular, weight: 400 },
      { path: Sora_500Medium, weight: 500 },
      { path: Sora_600SemiBold, weight: 600 },
      { path: Sora_700Bold, weight: 700 },
      { path: Sora_800ExtraBold, weight: 800 },
    ],
  },
];

function homeFor(status: ConnectionStatus): Href {
  if (status === 'unpaired') return '/pareamento';
  if (status === 'not-found') return '/pdv-nao-encontrado';
  if (status === 'food-disabled') return '/food-desligado';
  return '/';
}

function RootStack() {
  const { colors } = useTheme();
  const { status } = useConnection();
  // O tablet fica ligado na mesa: a tela não apaga sozinha.
  useKeepAwake();
  useKioskLock();
  useCatalogDay();
  // Se a fonte falhar, o app segue com a fonte do sistema em vez de travar na splash.
  const [fontsLoaded, fontError] = useFonts(SORA);
  const loading = status === 'loading' || (!fontsLoaded && !fontError);

  // "offline" mantém o cliente na tela: uma faixa avisa e o app tenta de novo sozinho.
  const ready = status === 'online' || status === 'offline';

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);

  // Outro PDV tem outro cardápio: o pedido em montagem não vale mais.
  useEffect(() => {
    if (status === 'unpaired') cart.clear();
  }, [status]);

  // A tela de cada estado. Quando o estado muda (pareou, o PDV voltou, o aparelho foi revogado), a pilha é limpa e o app
  // vai para ela: sem isso o roteador escolhe sozinho e pode parar nos ajustes, que ficam liberados quase sempre.
  // Fica num efeito para rodar depois que o guard já mudou; navegar antes seria ignorado.
  const home = loading ? null : homeFor(status);
  const lastHome = useRef<Href | null>(null);
  useEffect(() => {
    if (home && home !== lastHome.current) {
      if (router.canDismiss()) router.dismissAll();
      router.replace(home);
    }
    lastHome.current = home;
  }, [home]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgPage } }}>
      <Stack.Protected guard={status === 'unpaired'}>
        <Stack.Screen name="pareamento/index" />
        <Stack.Screen name="pareamento/manual" />
        <Stack.Screen name="pareamento/sair" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'not-found'}>
        <Stack.Screen name="pdv-nao-encontrado" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'food-disabled'}>
        <Stack.Screen name="food-desligado" />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(cardapio)" />
      </Stack.Protected>
      {/* Também abre com o PDV fora do ar. */}
      <Stack.Protected guard={status !== 'unpaired'}>
        <Stack.Screen name="ajustes" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <StatusBar hidden />
      <NavigationBar hidden />
      <QueryClientProvider client={queryClient}>
        <ConnectionProvider>
          <RootStack />
          <ToastHost />
          <DialogHost />
        </ConnectionProvider>
      </QueryClientProvider>
    </KeyboardProvider>
  );
}
