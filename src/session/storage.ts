import * as SecureStore from 'expo-secure-store';

import type { Collaborator } from '@/api/types';

/** Sessão do colaborador. O deviceId amarra a sessão ao pareamento: pareou de novo, a sessão antiga não vale. */
export type StoredSession = { sessionToken: string; collaborator: Collaborator; deviceId: string };

const SESSION_KEY = 'pdv.session';
/** Último colaborador que entrou neste aparelho, para já vir escolhido no login. */
const LAST_COLLABORATOR_KEY = 'pdv.lastCollaboratorId';

export async function loadSession(): Promise<StoredSession | null> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }
}

export function saveSession(s: StoredSession) {
  return SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(s));
}

export function clearSession() {
  return SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function loadLastCollaboratorId(): Promise<number | null> {
  const raw = await SecureStore.getItemAsync(LAST_COLLABORATOR_KEY);
  const id = raw ? Number(raw) : NaN;
  return Number.isInteger(id) ? id : null;
}

export function saveLastCollaboratorId(id: number) {
  return SecureStore.setItemAsync(LAST_COLLABORATOR_KEY, String(id));
}
