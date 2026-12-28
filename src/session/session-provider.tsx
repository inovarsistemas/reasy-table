/**
 * Sessão do colaborador que instalou o tablet (§7 do guia). É provisória: a API ainda não tem um acesso próprio
 * da mesa (docs/pedidos-api-pdv.md). Aqui também fica o tratamento dos 401 num lugar só (§12):
 *   session_invalid → volta para o login
 *   device_invalid  → apaga o pareamento e volta para o pareamento
 */
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import { isApiError } from '@/api/errors';
import { queryClient } from '@/api/query-client';
import { createSession, deleteSession } from '@/api/session';
import type { Collaborator } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';

import {
  clearSession,
  loadLastCollaboratorId,
  loadSession,
  saveLastCollaboratorId,
  saveSession,
  type StoredSession,
} from './storage';

export type SessionStatus = 'loading' | 'signed-out' | 'signed-in';

type SessionContextValue = {
  status: SessionStatus;
  collaborator: Collaborator | null;
  sessionToken: string | null;
  lastCollaboratorId: number | null;
  /** Entra com o colaborador escolhido. Lança ApiError/NetworkError (use loginErrorMessage). */
  signIn: (collaboratorId: number, password: string) => Promise<void>;
  /** Sai neste tablet e avisa o PDV sem esperar a resposta. */
  signOut: () => void;
  /** Trata os 401 de qualquer chamada. Devolve true se o erro já foi resolvido aqui. */
  handleAuthError: (e: unknown) => boolean;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { status: connection, pairing, forgetPdv } = useConnection();
  // undefined: ainda lendo o SecureStore.
  const [stored, setStored] = useState<StoredSession | null | undefined>(undefined);
  const [lastCollaboratorId, setLastCollaboratorId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([loadSession(), loadLastCollaboratorId()])
      .then(([s, id]) => {
        setStored(s);
        setLastCollaboratorId(id);
      })
      .catch(() => setStored(null));
  }, []);

  const drop = useCallback(() => {
    setStored(null);
    void clearSession();
    queryClient.clear();
  }, []);

  // Sessão de outro pareamento (pareou de novo ou o pareamento foi apagado) não vale mais:
  // some na hora pela comparação abaixo, e o efeito apaga do aparelho.
  const deviceId = pairing?.deviceId ?? null;
  const session = stored && stored.deviceId === deviceId ? stored : null;
  useEffect(() => {
    if (connection !== 'loading' && stored && stored.deviceId !== deviceId) void clearSession();
  }, [connection, stored, deviceId]);

  const handleAuthError = useCallback(
    (e: unknown) => {
      if (isApiError(e, 'session_invalid')) {
        drop();
        return true;
      }
      if (isApiError(e, 'device_invalid')) {
        drop();
        void forgetPdv();
        return true;
      }
      return false;
    },
    [drop, forgetPdv],
  );

  const value: SessionContextValue = {
    status: stored === undefined ? 'loading' : session ? 'signed-in' : 'signed-out',
    collaborator: session?.collaborator ?? null,
    sessionToken: session?.sessionToken ?? null,
    lastCollaboratorId,
    signIn: async (collaboratorId, password) => {
      if (!pairing) throw new Error('Aparelho sem pareamento.');
      try {
        const res = await createSession(pairing, pairing.deviceToken, { collaboratorId, password });
        const next = { sessionToken: res.sessionToken, collaborator: res.collaborator, deviceId: pairing.deviceId };
        await saveSession(next);
        setStored(next);
        setLastCollaboratorId(res.collaborator.id);
        void saveLastCollaboratorId(res.collaborator.id);
      } catch (e) {
        handleAuthError(e);
        throw e;
      }
    },
    signOut: () => {
      const token = session?.sessionToken;
      drop();
      if (token && pairing) deleteSession(pairing, token).catch(() => undefined);
    },
    handleAuthError,
  };

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession precisa estar dentro de <SessionProvider>');
  return ctx;
}
