import * as SecureStore from 'expo-secure-store';

/**
 * A mesa onde o tablet fica e o PIN dos ajustes. O centralId amarra a mesa ao PDV: ao parear com outro,
 * a mesa precisa ser escolhida de novo; ao parear de novo com o mesmo, ela continua valendo.
 */
export type StoredTable = { number: number; pin: string; centralId: string };

const TABLE_KEY = 'tablet.table';

export async function loadTable(): Promise<StoredTable | null> {
  const raw = await SecureStore.getItemAsync(TABLE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredTable;
  } catch {
    await SecureStore.deleteItemAsync(TABLE_KEY);
    return null;
  }
}

export function saveTable(t: StoredTable) {
  return SecureStore.setItemAsync(TABLE_KEY, JSON.stringify(t));
}
