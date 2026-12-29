/** Como este tablet recebe pedidos, conforme as configurações do Food no PDV (GET /v1/device). */
import type { DeviceInfo } from '@/api/types';

/**
 * - mesa: o pedido vai para a mesa do tablet;
 * - comanda: vai para a comanda que o cliente ler, e o PDV grava nela a mesa do tablet;
 * - cardapio: a loja não aceita pedido pelo tablet, que só mostra o cardápio.
 */
export type DeviceMode = 'mesa' | 'comanda' | 'cardapio';

/** null: Reasy que ainda não tem a rota. Fica só com mesas, como sempre foi no tablet. */
export function deviceMode(device: DeviceInfo | null): DeviceMode {
  return device ? (device.orderMode ?? 'cardapio') : 'mesa';
}

const LABELS: Record<DeviceMode, string> = {
  mesa: 'Mesa',
  comanda: 'Comanda, com a mesa deste tablet',
  cardapio: 'Só cardápio: a loja não aceita pedido pelo tablet',
};

/** Para a equipe conferir nos ajustes. */
export const deviceModeLabel = (device: DeviceInfo | null) =>
  device ? LABELS[deviceMode(device)] : 'Mesa: este Reasy ainda não informa a forma de trabalho ao tablet';
