import type { PortraitDitherSettings } from '../Components/PixelDitherRaster.ts';

export type ContactArtSettings = PortraitDitherSettings & {
  height: number;
  x: number;
  y: number;
  zoom: number;
};
export const contactArtDefaults: ContactArtSettings = {
  contrast: 100,
  brightness: -0.25,
  threshold: 0.4,
  dither: 1.6,
  height: 8,
  x: 0,
  y: 0.35,
  zoom: 1.5,
};
