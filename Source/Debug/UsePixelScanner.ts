import { useEffect, useState, useSyncExternalStore } from 'react';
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
  const settings = usePixelScanner();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    updatePixelScannerSettings(loadState());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) persistState(settings);
  }, [loaded, settings]);
}
