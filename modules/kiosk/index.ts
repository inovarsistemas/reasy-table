import { requireNativeModule } from 'expo';

type KioskNative = {
  isOwner: () => boolean;
  lock: () => Promise<boolean>;
  release: () => Promise<void>;
  disown: () => Promise<void>;
};

const native = () => requireNativeModule<KioskNative>('Kiosk');

/** O app é o dono do dispositivo? Só assim o Android deixa travar o tablet de verdade. */
export const isKioskOwner = () => native().isOwner();

/** Prende o tablet no app e faz dele a tela inicial. Sem ser o dono, não faz nada e responde false. */
export const lockKiosk = () => native().lock();

/** Solta o tablet e abre a tela inicial do Android. O app trava de novo quando voltar para a frente. */
export const releaseKiosk = () => native().release();

/** Deixa de ser o dono do dispositivo, para poder desinstalar. Para travar de novo é preciso o computador. */
export const disownKiosk = () => native().disown();
