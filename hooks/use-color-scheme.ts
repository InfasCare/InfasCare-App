import { useSettings } from '@/contexts/SettingsContext';

/**
 * Tema efetivo do app ('light' | 'dark'): respeita a escolha feita em
 * Configurações (claro / escuro / automático) e, no automático, o tema do aparelho.
 * Use este hook em vez de `useColorScheme` do react-native.
 */
export function useColorScheme(): 'light' | 'dark' {
  return useSettings().resolvedColorScheme;
}
