import { useQueryClient, type Query } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

const CHECK_MS = 60_000;
/** O relógio do PDV pode estar atrasado em relação ao do aparelho: recarrega de novo um pouco depois da meia-noite. */
const LATE_MS = 10 * 60_000;

const catalogDay = () => [0, LATE_MS].map((late) => new Date(Date.now() - late).toDateString()).join('|');

/** As fotos ficam de fora: não dependem do dia e pesam para baixar. */
const isCatalogData = ({ queryKey }: Query) => queryKey[0] === 'catalog' && queryKey[1] !== 'image';

/**
 * As promoções valem por data, e a virada do dia não muda a `catalogVersion` nem gera aviso: o app recarrega o
 * catálogo sozinho. Se o PDV estava fora do ar na hora, tenta de novo a cada minuto.
 */
export function useCatalogDay() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let day = catalogDay();
    const check = () => {
      const now = catalogDay();
      if (now !== day) {
        day = now;
        void queryClient.invalidateQueries({ predicate: isCatalogData });
        return;
      }
      void queryClient.refetchQueries({
        type: 'active',
        predicate: (q) => isCatalogData(q) && q.state.isInvalidated && q.state.fetchStatus === 'idle',
      });
    };
    const timer = setInterval(check, CHECK_MS);
    // Com o app em segundo plano o relógio acima para.
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearInterval(timer);
      app.remove();
    };
  }, [queryClient]);
}
