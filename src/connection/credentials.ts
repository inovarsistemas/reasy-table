import * as SecureStore from 'expo-secure-store';

import type { PdvAddress } from '@/api/client';

/** O que o pareamento deixa salvo no aparelho (Keystore no Android, Keychain no iOS). */
export type Pairing = PdvAddress & {
  deviceToken: string;
  deviceId: string;
  centralId: string;
  centralPublicKey: string;
};

const PAIRING_KEY = 'pdv.pairing';

export async function loadPairing(): Promise<Pairing | null> {
  const raw = await SecureStore.getItemAsync(PAIRING_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Pairing;
  } catch {
    await SecureStore.deleteItemAsync(PAIRING_KEY);
    return null;
  }
}

export function savePairing(p: Pairing) {
  return SecureStore.setItemAsync(PAIRING_KEY, JSON.stringify(p));
}

export function clearPairing() {
  return SecureStore.deleteItemAsync(PAIRING_KEY);
}
