/**
 * Fotos do cardápio: dos produtos (GET /v1/catalog/products/{id}/image) e dos grupos
 * (GET /v1/catalog/groups/{id}/image). Só se pede a foto do que aparece na tela; a foto pronta fica num
 * arquivo no aparelho, separada pela `catalogVersion`. Quando o catálogo muda de versão, as fotos são pedidas
 * de novo e os arquivos da versão anterior são apagados.
 */
import { useQuery } from '@tanstack/react-query';
import { Directory, File, Paths } from 'expo-file-system';

import { getGroupImage, getProductImage } from '@/api/pdv';
import type { CatalogImage } from '@/api/types';

import { queryKeys, useAuthed, useCategoriesQuery } from './queries';

export type CatalogPhoto = { status: 'ready'; uri: string } | { status: 'pending' } | { status: 'none' };

/** Em `pending` o Reasy ainda está baixando: pede de novo neste intervalo. */
const PENDING_RETRY_MS = 4_000;
/** No máximo esta quantidade de fotos sendo pedidas ao mesmo tempo (cada uma tem até 2 MB). */
const MAX_PARALLEL = 3;

const EXT: Record<NonNullable<CatalogImage['mimeType']>, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** Produto e grupo podem ter o mesmo id: cada tipo tem sua rota e sua pasta no cache. */
type Kind = 'produtos' | 'grupos';
const fetchImage = { produtos: getProductImage, grupos: getGroupImage };
const dirs = { produtos: new Directory(Paths.cache, 'produtos'), grupos: new Directory(Paths.cache, 'grupos') };

/** catalogVersion é uma data RFC3339: vira um prefixo seguro para nome de arquivo. */
const versionTag = (version: string) => version.replace(/[^0-9A-Za-z]/g, '');

function cachedFile(kind: Kind, tag: string, id: number): File | null {
  try {
    for (const ext of Object.values(EXT)) {
      const file = new File(dirs[kind], `${tag}-${id}.${ext}`);
      if (file.exists) return file;
    }
  } catch {
    // Sem acesso ao cache: segue buscando no PDV.
  }
  return null;
}

const prunedTag: Partial<Record<Kind, string>> = {};
/** Apaga as fotos de versões anteriores do catálogo (uma vez por versão). */
function pruneOtherVersions(kind: Kind, tag: string) {
  if (prunedTag[kind] === tag) return;
  prunedTag[kind] = tag;
  const dir = dirs[kind];
  try {
    if (!dir.exists) return;
    for (const item of dir.list()) {
      if (item instanceof File && !item.name.startsWith(`${tag}-`)) item.delete();
    }
  } catch {
    // Limpeza é só economia de espaço; falhar não atrapalha.
  }
}

function saveFile(kind: Kind, tag: string, id: number, image: CatalogImage): File {
  const dir = dirs[kind];
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, `${tag}-${id}.${EXT[image.mimeType!]}`);
  file.create({ overwrite: true });
  file.writeSync(image.base64!, { encoding: 'base64' });
  return file;
}

// Fila simples para não pedir dezenas de fotos de uma vez quando a lista aparece.
let running = 0;
const waiting: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

/** Foto do arquivo, se já baixada nesta versão do catálogo; senão, do PDV. Sem id (null), não pede nada. */
export function useCatalogPhoto(kind: Kind, id: number | null) {
  const { ready, run } = useAuthed();
  const version = useCategoriesQuery().data?.catalogVersion;

  return useQuery({
    queryKey: queryKeys.catalogImage(version ?? '', kind, id),
    enabled: ready && !!version && id !== null,
    staleTime: Infinity,
    gcTime: 10 * 60_000,
    refetchInterval: (q) => (q.state.data?.status === 'pending' ? PENDING_RETRY_MS : false),
    queryFn: async (): Promise<CatalogPhoto> => {
      const tag = versionTag(version!);
      pruneOtherVersions(kind, tag);
      const cached = cachedFile(kind, tag, id!);
      if (cached) return { status: 'ready', uri: cached.uri };
      const image = await limited(() => run<CatalogImage>((auth) => fetchImage[kind](auth, id!)));
      if (image.status === 'ready' && image.base64 && image.mimeType && EXT[image.mimeType]) {
        try {
          return { status: 'ready', uri: saveFile(kind, tag, id!, image).uri };
        } catch {
          // Sem como gravar: mostra direto da resposta.
          return { status: 'ready', uri: `data:${image.mimeType};base64,${image.base64}` };
        }
      }
      return { status: image.status === 'pending' ? 'pending' : 'none' };
    },
  });
}
