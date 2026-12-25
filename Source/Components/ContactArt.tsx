import { useMemo } from 'react';
import { StaticDitherArt } from './StaticDitherArt.tsx';
import { contactArtDefaults } from '../Content/ContactArtSettings.ts';
import type { ContactArtSettings } from '../Content/ContactArtSettings.ts';
import village from '../Assets/ContactVillage.webp?url';

export function ContactArt({ settings = contactArtDefaults }: { settings?: ContactArtSettings }) {
  const style = useMemo(
    () => ({ aspectRatio: '100 / ' + String(settings.height) }),
    [settings.height],
  );
  return (
    <div className="contact-art" aria-hidden="true" style={style}>
      <StaticDitherArt
        url={village}
        settings={settings}
        zoom={settings.zoom}
        x={settings.x}
        y={settings.y}
      />
    </div>
  );
}
