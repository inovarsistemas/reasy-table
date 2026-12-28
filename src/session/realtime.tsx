/**
 * Tempo real (§11): mantém o GET /v1/events aberto enquanto há sessão, o PDV está online
 * e o app está na frente. O evento é só um aviso: ele marca como velhas as consultas afetadas,
 * e o React Query busca de novo o que estiver na tela.
 */
import { useQueryClient } from '@tanstack/react-query';
import { fetch } from 'expo/fetch';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { baseUrl } from '@/api/client';
import { ApiError } from '@/api/errors';
import { createSseParser, type SseEvent } from '@/api/events';
import type { OrderChangedEvent } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';
import { queryKeys } from '@/data/queries';

import { useSession } from './session-provider';

/** Sem nenhum dado (nem o ping de 15 s) por 45 s: a conexão morreu sem avisar. */
const SILENCE_MS = 45_000;
/** Passou da hora do ping (15 s): confere o PDV já, sem esperar o SILENCE_MS para avisar na tela. */
const LATE_PING_MS = 20_000;
const MAX_BACKOFF_MS = 30_000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Realtime() {
  const { status, pairing, retry: checkConnection } = useConnection();
  const { sessionToken, handleAuthError } = useSession();
  const queryClient = useQueryClient();
  const [active, setActive] = useState(AppState.currentState === 'active');
  // Último `id` (revision) recebido: vai no Last-Event-ID ao reconectar, inclusive depois do segundo plano.
  const lastId = useRef<string | undefined>(undefined);
  // O stream caiu e ainda não voltou: ao reconectar, busca tudo de novo (avisos podem ter se perdido).
  const dropped = useRef(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);

  const host = pairing?.host;
  const port = pairing?.port;
  const enabled = status === 'online' && active && !!sessionToken && !!host && !!port;

  useEffect(() => {
    if (!enabled || !host || !port || !sessionToken) return;
    let stopped = false;
    let controller: AbortController | null = null;

    const refreshOrders = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders() });
      void queryClient.invalidateQueries({ queryKey: ['order'] });
    };

    const handle = (e: SseEvent) => {
      if (e.id) lastId.current = e.id;
      if (e.event === 'order.changed') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
        void queryClient.invalidateQueries({ queryKey: queryKeys.orders() });
        try {
          const data = JSON.parse(e.data) as OrderChangedEvent;
          void queryClient.invalidateQueries({ queryKey: queryKeys.order(data.uuid) });
        } catch {
          void queryClient.invalidateQueries({ queryKey: ['order'] });
        }
      } else if (e.event === 'catalog.changed') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.catalog });
      } else if (e.event === 'resync') {
        // Avisos podem ter se perdido: busca tudo de novo.
        refreshOrders();
      }
    };

    const run = async () => {
      for (let attempt = 0; !stopped; attempt++) {
        controller = new AbortController();
        const ctrl = controller;
        let watchdog: ReturnType<typeof setTimeout> | undefined;
        let latePing: ReturnType<typeof setTimeout> | undefined;
        const kick = () => {
          clearTimeout(watchdog);
          clearTimeout(latePing);
          watchdog = setTimeout(() => ctrl.abort(), SILENCE_MS);
          latePing = setTimeout(() => void checkConnection(), LATE_PING_MS);
        };
        try {
          kick();
          const headers: Record<string, string> = {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${sessionToken}`,
          };
          if (lastId.current) headers['Last-Event-ID'] = lastId.current;
          const res = await fetch(`${baseUrl({ host, port })}/events`, { headers, signal: ctrl.signal });
          if (res.status === 401) {
            const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
            handleAuthError(new ApiError(401, body.error ?? 'session_invalid', body.message ?? ''));
            return;
          }
          if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
          // Voltou depois de cair ou do segundo plano: pode ter perdido avisos.
          if (dropped.current || lastId.current) refreshOrders();
          dropped.current = false;
          attempt = 0;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          const feed = createSseParser(handle);
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            kick();
            feed(decoder.decode(value, { stream: true }));
          }
        } catch {
          // Rede caiu, watchdog ou o app saiu da frente: tenta de novo abaixo (se ainda fizer sentido).
        } finally {
          clearTimeout(watchdog);
          clearTimeout(latePing);
        }
        dropped.current = true;
        if (stopped) return;
        // Se o PDV não responder, o estado vira "offline": o cabeçalho avisa e a conferência repete sozinha.
        void checkConnection();
        await sleep(Math.min(MAX_BACKOFF_MS, 1_000 * 2 ** Math.min(attempt, 5)));
      }
    };

    void run();
    return () => {
      stopped = true;
      controller?.abort();
    };
  }, [enabled, host, port, sessionToken, handleAuthError, queryClient, checkConnection]);

  return null;
}
