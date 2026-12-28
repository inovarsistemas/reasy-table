import { router } from 'expo-router';

import { Pareamento } from '@/screens/pareamento';

/** Leitura do QR a partir do login: o PDV atual só é trocado se o novo parear. */
export default function TrocarPdvRoute() {
  // Se o PDV novo estiver com o Food desligado, o guard já trocou de tela e não há para onde voltar.
  return <Pareamento onClose={() => router.canGoBack() && router.back()} />;
}
