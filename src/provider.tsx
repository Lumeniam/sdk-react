import React, { useEffect, useRef } from 'react';
import { LumeniamClient, LumeniamClientConfig } from './lumeniam-client';
import { LumeniamContext } from './context';

interface LumeniamProviderProps {
  config: LumeniamClientConfig;
  children: React.ReactNode;
}

export function LumeniamProvider({ config, children }: LumeniamProviderProps) {
  const clientRef = useRef<LumeniamClient | null>(null);

  if (!clientRef.current) {
    clientRef.current = new LumeniamClient(config);
  }

  useEffect(() => {
    const client = clientRef.current;
    client?.init();
    return () => client?.destroy();
  }, []);

  return (
    <LumeniamContext.Provider value={clientRef.current}>
      {children}
    </LumeniamContext.Provider>
  );
}
