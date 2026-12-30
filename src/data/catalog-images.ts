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

import { cachedImage, limited, PENDING_RETRY_MS, toPhoto, type CatalogPhoto } from './image-files';
import { queryKeys, useAuthed, useCategoriesQuery } from './queries';

/** Produto e grupo podem ter o mesmo id: cada tipo tem sua rota e sua pasta no cache. */
type Kind = 'produtos' | 'grupos';
const fetchImage = { produtos: getProductImage, grupos: getGroupImage };
const dirs = { produtos: new Directory(Paths.cache, 'produtos'), grupos: new Directory(Paths.cache, 'grupos') };

/** catalogVersion é uma data RFC3339: vira um prefixo seguro para nome de arquivo. */
const versionTag = (version: string) => version.replace(/[^0-9A-Za-z]/g, '');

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
      const name = `${tag}-${id}`;
      return (
        cachedImage(dirs[kind], name) ??
        toPhoto(dirs[kind], name, await limited(() => run<CatalogImage>((auth) => fetchImage[kind](auth, id!))))
      );
    },
  });
}
