import { QueryClient } from '@tanstack/react-query';

import { isRetryable } from './errors';

/** Cache das consultas ao PDV. Só tenta de novo quando não houve resposta ou o PDV estava ocupado. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, e) => isRetryable(e) && failures < 2,
    },
  },
});
