import { useEffect, useSyncExternalStore } from 'react';
import {
  getPixelScannerSettings,
  getServerPixelScannerSettings,
  subscribePixelScannerSettings,
  updatePixelScannerSettings,
} from '../Components/PixelScannerStore.ts';
import type { PixelScannerSettings } from '../Components/PixelScannerStore.ts';
import { loadState, persistState } from './PixelScannerState.ts';

export function usePixelScanner(): PixelScannerSettings {
  return useSyncExternalStore(
    subscribePixelScannerSettings,
    getPixelScannerSettings,
    getServerPixelScannerSettings,
  );
}

export function usePixelScannerDebug(): void {
  useEffect(() => {
    updatePixelScannerSettings(loadState());
    const persist = () => {
      persistState(getPixelScannerSettings());
    };
    persist();
    return subscribePixelScannerSettings(persist);
  }, []);
}
