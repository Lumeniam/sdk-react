import { createContext } from 'react';
import { LumeniamClient } from './lumeniam-client';

export const LumeniamContext = createContext<LumeniamClient | null>(null);
