import { router } from 'expo-router';

import { Unlock } from '@/screens/ajustes/unlock';

import { releaseKiosk } from '../../../modules/kiosk';

/** Sair do app com o tablet travado e sem pareamento. */
export default function SairRoute() {
  return (
    <Unlock
      title="Sair do app"
      action="Sair"
      onClose={() => router.back()}
      onUnlock={() => {
        router.back();
        void releaseKiosk();
      }}
    />
  );
}
