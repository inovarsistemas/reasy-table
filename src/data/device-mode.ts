/** Como o restaurante trabalha, conforme as configurações do Food no PDV. */
import type { DeviceSettings } from '@/api/types';

/**
 * - mesa: o pedido vai para a mesa do tablet;
 * - comanda: vai para a comanda que o cliente ler, sem mesa;
 * - comanda-mesa: vai para a comanda, e o PDV anota nela a mesa do tablet ("Mesa na comanda").
 * Mesas e comandas ligadas juntas: valem as comandas, como no app do garçom.
 */
export type DeviceMode = 'mesa' | 'comanda' | 'comanda-mesa';

/** null: Reasy que ainda não informa. Fica só com mesas, como sempre foi no tablet. */
export function deviceMode(settings: DeviceSettings | null): DeviceMode {
  if (!settings?.usesComandas) return 'mesa';
  return settings.comandaTableEnabled ? 'comanda-mesa' : 'comanda';
}

const LABELS: Record<DeviceMode, string> = {
  mesa: 'Só mesas',
  comanda: 'Só comandas',
  'comanda-mesa': 'Comandas com a mesa do tablet',
};

/** Para a equipe conferir nos ajustes. */
export const deviceModeLabel = (settings: DeviceSettings | null) =>
  settings ? LABELS[deviceMode(settings)] : 'Só mesas: este Reasy ainda não informa a forma de trabalho ao tablet';
