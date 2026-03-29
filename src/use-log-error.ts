import { useContext, useCallback } from 'react';
import { LumeniamContext } from './context';

export function useLogError() {
  const client = useContext(LumeniamContext);

  const logError = useCallback(
    (error: Error, context?: Record<string, unknown>) => {
      if (!client) {
        console.warn('[Lumeniam] No client found. Wrap your app with LumeniamProvider.');
        return;
      }
      client.captureError(error, context);
    },
    [client],
  );

  return { logError };
}
