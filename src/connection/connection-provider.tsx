/**
 * Estado da conexão com o PDV central (§4 a §6 do guia).
 *
 *   loading → unpaired | not-found | food-disabled | online
 *   online  → offline (conferência falhou depois de já ter conectado: o app avisa e tenta de novo)
 *
 * A conferência roda ao abrir, ao voltar do segundo plano e quando o Wi-Fi volta.
 * Nenhum token é enviado antes de a conferência passar.
 */
import * as Device from 'expo-device';
import { addNetworkStateListener } from 'expo-network';
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { PdvAddress } from '@/api/client';
import { pair } from '@/api/pairing';
import type { HealthResponse, PairingQr } from '@/api/types';

import { clearPairing, loadPairing, savePairing, type Pairing } from './credentials';
import { findPdv } from './discovery';
import { checkPdv } from './verify';

export type ConnectionStatus = 'loading' | 'unpaired' | 'not-found' | 'food-disabled' | 'online' | 'offline';

type ConnectionContextValue = {
  status: ConnectionStatus;
  pairing: Pairing | null;
  storeName: string | null;
  /** Confere de novo agora (botão "Tentar de novo"). */
  retry: () => Promise<void>;
  /** Pareia com o QR lido no PDV. Lança erro com mensagem pronta para mostrar. */
  pairWithQr: (qr: PairingQr) => Promise<void>;
  /** Só em desenvolvimento: pareia com host, porta e código digitados, sem o centralId do QR. */
  pairManually: (address: PdvAddress, code: string) => Promise<void>;
  /** Apaga o pareamento deste aparelho (aparelho revogado ou troca de PDV). */
  forgetPdv: () => Promise<void>;
};

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

/** Com o PDV fora, o Food desligado ou o app sem conexão, tenta de novo a cada 10 s. */
const RETRY_EVERY_MS = 10_000;
const PAIRING_CHECK_TIMEOUT_MS = 5_000;

export class PairingError extends Error {}

function deviceName() {
  const model = [Device.manufacturer, Device.modelName].filter(Boolean).join(' ');
  return `Mesa - ${model || 'tablet'}`;
}

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>('loading');
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [storeName, setStoreName] = useState<string | null>(null);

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
    loadPairing().then((saved) => {
      if (cancelled) return;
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

  // Sem conexão ou Food desligado: tenta de novo sozinho.
  useEffect(() => {
    if (status !== 'offline' && status !== 'not-found' && status !== 'food-disabled') return;
    const id = setInterval(() => {
      if (AppState.currentState === 'active') void check();
    }, RETRY_EVERY_MS);
    return () => clearInterval(id);
  }, [status, check]);

  const completePairing = useCallback(
    async (address: PdvAddress, code: string, expectedCentralId: string | null) => {
      const res = await pair(address, { code, deviceName: deviceName() });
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
      applyHealth(verified.health);
    },
    [applyHealth],
  );

  const value: ConnectionContextValue = {
    status,
    pairing,
    storeName,
    retry: check,
    pairWithQr: (qr) => completePairing({ host: qr.host, port: qr.port }, qr.code, qr.centralId),
    pairManually: (address, code) => {
      if (!__DEV__) return Promise.reject(new PairingError('Pareamento manual só em desenvolvimento.'));
      return completePairing(address, code, null);
    },
    forgetPdv: async () => {
      await clearPairing();
      pairingRef.current = null;
      setPairing(null);
      setStoreName(null);
      update('unpaired');
    },
  };

  return <ConnectionContext value={value}>{children}</ConnectionContext>;
}

export function useConnection() {
  const ctx = use(ConnectionContext);
  if (!ctx) throw new Error('useConnection precisa estar dentro de <ConnectionProvider>');
  return ctx;
}
