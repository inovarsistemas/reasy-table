import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useConnection } from '@/connection/connection-provider';

import { lockKiosk } from '../../modules/kiosk';

/**
 * Trava o tablet no app ao abrir e sempre que ele volta para a frente. Só depois do primeiro pareamento: antes disso não
 * há senha da Inovar no aparelho, e ninguém conseguiria sair.
 */
export function useKioskLock() {
  const { supportHash } = useConnection();
  const canExit = supportHash !== null;
  useEffect(() => {
    if (!canExit) return;
    // Falhou (app saindo da frente no meio, por exemplo): tenta de novo na próxima volta.
    const lock = () => void lockKiosk().catch(() => {});
    if (AppState.currentState === 'active') lock();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') lock();
    });
    return () => sub.remove();
  }, [canExit]);
}
