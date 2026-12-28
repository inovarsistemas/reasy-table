import * as SecureStore from 'expo-secure-store';

import type { PdvAddress } from '@/api/client';

/** O que o pareamento deixa salvo no aparelho (Keystore do Android). */
export type Pairing = PdvAddress & {
  deviceToken: string;
  deviceId: string;
  centralId: string;
  centralPublicKey: string;
  tableNumber: number;
  /** Hash Argon2id da senha da Inovar. Não mostrar nem gravar em log. */
  supportPasswordHash: string;
};

const PAIRING_KEY = 'pdv.pairing';
/** Da versão que entrava com um colaborador: sessão, último colaborador, mesa e PIN. */
const OLD_KEYS = ['pdv.session', 'pdv.lastCollaboratorId', 'tablet.table'];

function parse(raw: string): Pairing | null {
  try {
    const p = JSON.parse(raw) as Partial<Pairing>;
    // Sem mesa ou sem o hash, é um pareamento antigo (canal do garçom): o token não serve, precisa parear de novo.
    return p.deviceToken && p.tableNumber && p.supportPasswordHash ? (p as Pairing) : null;
  } catch {
    return null;
  }
}

export async function loadPairing(): Promise<Pairing | null> {
  const raw = await SecureStore.getItemAsync(PAIRING_KEY);
  if (!raw) return null;
  const pairing = parse(raw);
  if (!pairing) await Promise.all([PAIRING_KEY, ...OLD_KEYS].map((key) => SecureStore.deleteItemAsync(key)));
  return pairing;
}

export function savePairing(p: Pairing) {
  return SecureStore.setItemAsync(PAIRING_KEY, JSON.stringify(p));
}

export function clearPairing() {
  return SecureStore.deleteItemAsync(PAIRING_KEY);
}
