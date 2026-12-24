import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import ParticleRays from './ParticleRays.tsx';
import {
  subscribeParticleRaysSettings,
  getParticleRaysSettings,
  getServerParticleRaysSettings,
} from './ParticleRaysStore.ts';
export function ContactRays() {
  const settings = useSyncExternalStore(
    subscribeParticleRaysSettings,
    getParticleRaysSettings,
    getServerParticleRaysSettings,
  );
  const host = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, []);
  const style = useMemo(
    () => ({
      height: 'calc(' + String(settings.area) + ' * (100% + var(--layout-contact-rays-extension)))',
    }),
    [settings.area],
  );
  return (
    <div ref={host} className="contact-rays" aria-hidden="true" style={style}>
      {mounted && <ParticleRays settings={settings} />}
    </div>
  );
}
