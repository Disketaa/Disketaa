import { useEffect } from 'react';
import {
  defaultParticleRaysSettings,
  getParticleRaysSettings,
  subscribeParticleRaysSettings,
  updateParticleRaysSettings,
} from '../Components/ParticleRaysStore.ts';
const storageKey = 'disketaa:particle-rays-v2';
export const rayControls = [
  { key: 'area', label: 'Area height', min: 0.5, max: 2, step: 0.05 },
  { key: 'intensity', label: 'Intensity', min: 0, max: 2, step: 0.05 },
  { key: 'spread', label: 'Spread', min: 0.5, max: 2, step: 0.05 },
  { key: 'length', label: 'Length', min: 0.25, max: 1.5, step: 0.05 },
  { key: 'rayCount', label: 'Rays', min: 8, max: 48, step: 1 },
  { key: 'particleCount', label: 'Particles', min: 0, max: 2000, step: 50 },
  { key: 'speed', label: 'Speed', min: 0, max: 2, step: 0.05 },
] as const;
export function useParticleRaysDebug() {
  useEffect(() => {
    const settings = { ...defaultParticleRaysSettings };
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (typeof saved === 'object' && saved !== null) {
        for (const { key, min, max } of rayControls) {
          if (!(key in saved)) continue;
          const n = (saved as Record<string, unknown>)[key];
          if (typeof n === 'number' && Number.isFinite(n))
            settings[key] = Math.max(min, Math.min(max, n));
        }
      }
    } catch {
      /* use approved defaults */
    }
    updateParticleRaysSettings(settings);
    return subscribeParticleRaysSettings(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(getParticleRaysSettings()));
      } catch {
        /* optional */
      }
    });
  }, []);
}
