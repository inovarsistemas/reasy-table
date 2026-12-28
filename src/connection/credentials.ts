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
/** Fica mesmo sem pareamento: se o PDV revogar o tablet travado, a senha da Inovar ainda precisa soltá-lo. */
const SUPPORT_KEY = 'support.passwordHash';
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

export async function savePairing(p: Pairing) {
  await SecureStore.setItemAsync(PAIRING_KEY, JSON.stringify(p));
  await SecureStore.setItemAsync(SUPPORT_KEY, p.supportPasswordHash);
}

/** Hash da senha da Inovar do último pareamento. Null: este tablet nunca foi pareado. */
export function loadSupportHash(): Promise<string | null> {
  return SecureStore.getItemAsync(SUPPORT_KEY);
}

export function clearPairing() {
  return SecureStore.deleteItemAsync(PAIRING_KEY);
}
