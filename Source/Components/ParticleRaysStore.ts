export type ParticleRaysSettings = {
  intensity: number;
  spread: number;
  length: number;
  rayCount: number;
  particleCount: number;
  speed: number;
  area: number;
};
export const defaultParticleRaysSettings: ParticleRaysSettings = {
  intensity: 0.25,
  spread: 2,
  length: 0.75,
  rayCount: 24,
  particleCount: 2000,
  speed: 0.1,
  area: 2,
};
let current = defaultParticleRaysSettings;
const listeners = new Set<() => void>();
export function getParticleRaysSettings() {
  return current;
}
export function getServerParticleRaysSettings() {
  return defaultParticleRaysSettings;
}
export function subscribeParticleRaysSettings(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function updateParticleRaysSettings(settings: ParticleRaysSettings) {
  current = settings;
  for (const listener of listeners) listener();
}
