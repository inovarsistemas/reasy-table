/**
 * O que o restaurante cadastra no ERP para o tablet (GET /v1/device/settings) e as imagens de lá
 * (GET /v1/device/images/{id}). Busca ao abrir o app, ao começar um atendimento, depois de um 422 no chamado e de tempos em
 * tempos, porque o Reasy recebe as mudanças do ERP com o app já aberto.
 */
import { useQuery } from '@tanstack/react-query';
import { Directory, Paths } from 'expo-file-system';

import { getDeviceImage, getDeviceSettings } from '@/api/pdv';
import type { DeviceImageId } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';

import { cachedImage, limited, PENDING_RETRY_MS, toPhoto } from './image-files';
import { useAuthed } from './queries';

const dir = new Directory(Paths.cache, 'restaurante');
/** "none" é sem imagem por enquanto: vale perguntar de novo, sem pressa. */
const NONE_RETRY_MS = 60_000;

const REFRESH_MS = 60_000;

/** data null: Reasy ainda sem a rota. */
export function useDeviceSettingsQuery() {
  const { ready, run } = useAuthed();
  return useQuery({
    queryKey: ['device-settings'],
    queryFn: () => run(getDeviceSettings),
    enabled: ready,
    staleTime: Infinity,
    refetchInterval: REFRESH_MS,
    gcTime: Infinity,
  });
}

/** Logo ou banner. A imagem que muda ganha outro id, então o arquivo vale para sempre; o PDV entra no nome porque o id é dele. */
export function useDeviceImage(id: DeviceImageId | null) {
  const { ready, run } = useAuthed();
  const central = useConnection().pairing?.centralId ?? '';
  return useQuery({
    queryKey: ['device-image', central, id],
    enabled: ready && id !== null,
    staleTime: Infinity,
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      return status === 'pending' ? PENDING_RETRY_MS : status === 'none' ? NONE_RETRY_MS : false;
    },
    queryFn: async () => {
      const name = `${central}-${id}`.replace(/[^0-9A-Za-z-]/g, '_');
      return cachedImage(dir, name) ?? toPhoto(dir, name, await limited(() => run((auth) => getDeviceImage(auth, id!))));
    },
  });
}
