import { StaticDitherArt } from './StaticDitherArt.tsx';
import { activityWaveSettings } from '../Content/ActivityWaveSettings.ts';
import wave from '../Assets/ActivityWave.webp?url';

export function ActivityWave() {
  return <StaticDitherArt url={wave} settings={activityWaveSettings} />;
}
