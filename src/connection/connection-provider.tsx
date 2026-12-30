/**
 * Estado da conexão com o PDV central (§4 a §6 do guia).
 *
 *   loading → unpaired | not-found | food-disabled | online
 *   online  → offline (conferência falhou depois de já ter conectado: o app avisa e tenta de novo)
 *
 * A conferência roda ao abrir, ao voltar do segundo plano, quando o Wi-Fi volta e a cada 30 s: o tablet não tem
 * tempo real (/events), então é ela que percebe a queda do PDV.
 * Nenhum token é enviado antes de a conferência passar.
 */
import * as Device from 'expo-device';
import { addNetworkStateListener } from 'expo-network';
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { PdvAddress } from '@/api/client';
import { isApiError, PairingError } from '@/api/errors';
import { pair } from '@/api/pairing';
import { putDeviceTable } from '@/api/pdv';
import { queryClient } from '@/api/query-client';
import type { HealthResponse, PairingQr } from '@/api/types';

import { clearPairing, loadPairing, loadSupportHash, savePairing, type Pairing } from './credentials';
import { findPdv } from './discovery';
import { checkPdv } from './verify';

export type ConnectionStatus = 'loading' | 'unpaired' | 'not-found' | 'food-disabled' | 'online' | 'offline';

type ConnectionContextValue = {
  status: ConnectionStatus;
  pairing: Pairing | null;
  storeName: string | null;
  /** Hash da senha da Inovar; continua valendo depois de o pareamento ser apagado. Null: nunca pareou. */
  supportHash: string | null;
  /** A mesa cadastrada neste aparelho. */
  tableNumber: number | null;
  /** Confere de novo agora (botão "Tentar de novo"). */
  retry: () => Promise<void>;
  /**
   * Pareia com o QR lido no PDV, já com a mesa. Lança erro com mensagem pronta para mostrar. Mesa recusada (400 ou
   * 422) não gasta o código: dá para corrigir e enviar de novo.
   */
  pairWithQr: (qr: PairingQr, tableNumber: number) => Promise<void>;
  /** Só em desenvolvimento: pareia com host, porta e código digitados, sem o centralId do QR. */
  pairManually: (address: PdvAddress, code: string, tableNumber: number) => Promise<void>;
  /** Muda a mesa do aparelho no PDV. Quem chama já passou pela senha dos ajustes. */
  changeTable: (tableNumber: number) => Promise<void>;
  /** O PDV disse em qual mesa o aparelho está: vale a dele. */
  syncTable: (tableNumber: number) => void;
  /** Trata o 401 de qualquer chamada: aparelho revogado volta ao pareamento. */
  handleAuthError: (e: unknown) => void;
  /** Apaga o pareamento deste aparelho (aparelho revogado ou troca de PDV). */
  forgetPdv: () => Promise<void>;
};

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

/** Com o PDV fora, o Food desligado ou o app sem conexão, tenta de novo a cada 10 s. */
const RETRY_EVERY_MS = 10_000;
const CHECK_EVERY_MS = 30_000;
const PAIRING_CHECK_TIMEOUT_MS = 5_000;

function deviceName() {
  const model = [Device.manufacturer, Device.modelName].filter(Boolean).join(' ');
  return `Tablet - ${model || 'tablet'}`;
}

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>('loading');
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [storeName, setStoreName] = useState<string | null>(null);
  const [supportHash, setSupportHash] = useState<string | null>(null);

  // Refs para os listeners de AppState/Wi-Fi verem o estado atual sem recriar a inscrição.
  const pairingRef = useRef<Pairing | null>(null);
  const statusRef = useRef<ConnectionStatus>('loading');
  const checking = useRef<Promise<void> | null>(null);

  const update = useCallback((next: ConnectionStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const applyHealth = useCallback(
    (health: HealthResponse) => {
      setStoreName(health.storeName);
      update(health.foodEnabled ? 'online' : 'food-disabled');
    },
    [update],
  );

  const check = useCallback(() => {
    const current = pairingRef.current;
    if (!current) return Promise.resolve();
    // Uma conferência por vez: quem chamar durante uma em andamento espera a mesma.
    checking.current ??= (async () => {
      const found = await findPdv(current);
      // Pareou com outro PDV durante a busca: este resultado é do anterior e não vale mais.
      if (pairingRef.current !== current) return;
      if (found) {
        if (found.address.host !== current.host || found.address.port !== current.port) {
          const moved = { ...current, ...found.address };
          pairingRef.current = moved;
          setPairing(moved);
          await savePairing(moved);
        }
        applyHealth(found.health);
      } else {
        // Já esteve conectado nesta sessão: avisa sem tirar o cliente da tela.
        const wasConnected = statusRef.current === 'online' || statusRef.current === 'offline';
        update(wasConnected ? 'offline' : 'not-found');
      }
    })().finally(() => {
      checking.current = null;
    });
    return checking.current;
  }, [applyHealth, update]);

  // Abertura do app: carrega o pareamento salvo e confere.
  useEffect(() => {
    let cancelled = false;
    Promise.all([loadPairing(), loadSupportHash()]).then(([saved, hash]) => {
      if (cancelled) return;
      // Pareado por uma versão que ainda não guardava o hash à parte: guarda agora.
      if (saved && saved.supportPasswordHash !== hash) void savePairing(saved);
      setSupportHash(saved?.supportPasswordHash ?? hash);
      pairingRef.current = saved;
      setPairing(saved);
      if (!saved) update('unpaired');
      else void check();
    });
    return () => {
      cancelled = true;
    };
  }, [check, update]);

  // Voltou do segundo plano ou o Wi-Fi voltou: confere de novo.
  useEffect(() => {
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active' && pairingRef.current) void check();
    });
    const net = addNetworkStateListener(({ isConnected }) => {
      if (isConnected && pairingRef.current) void check();
    });
    return () => {
      app.remove();
      net.remove();
    };
  }, [check]);

  // Conectado, confere de tempos em tempos; sem conexão ou com o Food desligado, tenta de novo mais rápido.
  useEffect(() => {
    if (status === 'loading' || status === 'unpaired') return;
    const id = setInterval(() => {
      if (AppState.currentState === 'active') void check();
    }, status === 'online' ? CHECK_EVERY_MS : RETRY_EVERY_MS);
    return () => clearInterval(id);
  }, [status, check]);

  const completePairing = useCallback(
    async (address: PdvAddress, code: string, tableNumber: number, expectedCentralId: string | null) => {
      const res = await pair(address, { code, deviceName: deviceName(), tableNumber });
      if (expectedCentralId && res.centralId !== expectedCentralId) {
        throw new PairingError('O PDV que respondeu não é o do QR. Gere outro QR no PDV e tente de novo.');
      }
      const next: Pairing = { ...address, ...res };
      const verified = await checkPdv(address, next, PAIRING_CHECK_TIMEOUT_MS);
      if (!verified.ok) {
        throw new PairingError('Não foi possível conferir a identidade do PDV. Gere outro QR e tente de novo.');
      }
      await savePairing(next);
      pairingRef.current = next;
      setPairing(next);
      setSupportHash(next.supportPasswordHash);
      applyHealth(verified.health);
    },
    [applyHealth],
  );

  const forgetPdv = useCallback(async () => {
    pairingRef.current = null;
    setPairing(null);
    setStoreName(null);
    update('unpaired');
    queryClient.clear();
    await clearPairing();
  }, [update]);

  const handleAuthError = useCallback(
    (e: unknown) => {
      if (isApiError(e, 'device_invalid')) void forgetPdv();
    },
    [forgetPdv],
  );

  const saveTable = useCallback(async (tableNumber: number) => {
    const current = pairingRef.current;
    if (!current || current.tableNumber === tableNumber) return;
    const next = { ...current, tableNumber };
    pairingRef.current = next;
    setPairing(next);
    await savePairing(next);
  }, []);
  const syncTable = useCallback((tableNumber: number) => void saveTable(tableNumber), [saveTable]);

  const value: ConnectionContextValue = {
    status,
    pairing,
    storeName,
    supportHash,
    tableNumber: pairing?.tableNumber ?? null,
    retry: check,
    pairWithQr: (qr, tableNumber) =>
      completePairing({ host: qr.host, port: qr.port }, qr.code, tableNumber, qr.centralId),
    pairManually: (address, code, tableNumber) => {
      if (!__DEV__) return Promise.reject(new PairingError('Pareamento manual só em desenvolvimento.'));
      return completePairing(address, code, tableNumber, null);
    },
    changeTable: async (tableNumber) => {
      if (!pairing) throw new Error('Tablet sem pareamento.');
      try {
        const res = await putDeviceTable({ address: pairing, token: pairing.deviceToken }, tableNumber);
        await saveTable(res.tableNumber);
      } catch (e) {
        handleAuthError(e);
        throw e;
      }
    },
    syncTable,
    handleAuthError,
    forgetPdv,
  };

  return <ConnectionContext value={value}>{children}</ConnectionContext>;
}

export function useConnection() {
  const ctx = use(ConnectionContext);
  if (!ctx) throw new Error('useConnection precisa estar dentro de <ConnectionProvider>');
  return ctx;
}
