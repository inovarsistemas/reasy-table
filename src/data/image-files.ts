/** Imagens do PDV (vêm em base64) guardadas em arquivo no aparelho. */
import { File, type Directory } from 'expo-file-system';

import type { CatalogImage } from '@/api/types';

export type CatalogPhoto = { status: 'ready'; uri: string } | { status: 'pending' } | { status: 'none' };

/** Em `pending` o Reasy ainda está baixando: pede de novo neste intervalo. */
export const PENDING_RETRY_MS = 4_000;
/** No máximo esta quantidade de fotos sendo pedidas ao mesmo tempo (cada uma tem até 2 MB). */
const MAX_PARALLEL = 3;

const EXT: Record<NonNullable<CatalogImage['mimeType']>, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function cachedImage(dir: Directory, name: string): CatalogPhoto | null {
  try {
    for (const ext of Object.values(EXT)) {
      const file = new File(dir, `${name}.${ext}`);
      if (file.exists) return { status: 'ready', uri: file.uri };
    }
  } catch {
    // Sem acesso ao cache: segue buscando no PDV.
  }
  return null;
}

/** Grava a imagem pronta e devolve o endereço dela. */
export function toPhoto(dir: Directory, name: string, image: CatalogImage): CatalogPhoto {
  if (image.status === 'ready' && image.base64 && image.mimeType && EXT[image.mimeType]) {
    try {
      dir.create({ intermediates: true, idempotent: true });
      const file = new File(dir, `${name}.${EXT[image.mimeType]}`);
      file.create({ overwrite: true });
      file.writeSync(image.base64, { encoding: 'base64' });
      return { status: 'ready', uri: file.uri };
    } catch {
      // Sem como gravar: mostra direto da resposta.
      return { status: 'ready', uri: `data:${image.mimeType};base64,${image.base64}` };
    }
  }
  return { status: image.status === 'pending' ? 'pending' : 'none' };
}

// Fila simples para não pedir dezenas de fotos de uma vez quando a lista aparece.
let running = 0;
const waiting: (() => void)[] = [];
export async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}
