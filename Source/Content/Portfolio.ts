export type Illustration = { file: string; width: number; height: number; alt: string };
export type Project = {
  id: string;
  number: string;
  title: string;
  category: string;
  variant: '' | 'reversed' | 'third';
  description: string;
  role: string;
  caption: string;
  illustration: Illustration;
};
export const Illustrations = {
  word: { file: 'Wordmark', width: 768, height: 178, alt: '' },
  hero: { file: 'FoldedField', width: 1000, height: 310, alt: 'Folded field made of ruled lines' },
  apricot: {
    file: 'Apricot',
    width: 1000,
    height: 600,
    alt: 'A halftone apricot with a single leaf',
  },
  bezdna: { file: 'Bezdna', width: 1000, height: 600, alt: 'Woven monochrome sound wave' },
  wallpaper: { file: 'Wallpaper', width: 1000, height: 600, alt: 'Pixel city against a red sun' },
  pixels: { file: 'Pixels', width: 1000, height: 500, alt: 'Four stages of a pixel tree' },
} satisfies Record<string, Illustration>;
export const Profile = {
  name: 'Disketaa',
  role: ['Product Designer', '& Builder'] as const,
  intro: 'I design interfaces, draw pixels, and build tools around the way people actually work.',
  heroCaption: 'Construction study / folded field',
  pixels:
    'Drawing with a fixed set of squares changes what matters. Silhouette first, then light, then the handful of pixels that tell you what you’re looking at.',
  about:
    'I’m Disketaa. I work between visual design and software, using prototypes to find out which ideas hold up in use.',
  github: 'https://github.com/Disketaa',
};
export const Navigation = [
  { href: '#work', label: 'Index' },
  { href: '#practice', label: 'Practice' },
  { href: '#contact', label: 'Contact ↗' },
];
export const Projects: readonly Project[] = [
  {
    id: 'apricot',
    number: '01',
    title: 'Apricot',
    category: 'APPLICATION',
    variant: '',
    description:
      'A considered home for a repetitive task: apply a retouching template across a photo set, review the result and keep the original safe.',
    role: 'Product design + build',
    caption: 'Halftone fruit / image pipeline',
    illustration: Illustrations.apricot,
  },
  {
    id: 'bezdna',
    number: '02',
    title: 'Bezdna',
    category: 'MUSIC DISCOVERY',
    variant: 'reversed',
    description:
      'An interface for following one track into the next. Search, artwork and the listening queue share the same visual language.',
    role: 'Interface + interaction',
    caption: 'Frequency landscape / artwork',
    illustration: Illustrations.bezdna,
  },
  {
    id: 'wallpaper',
    number: '03',
    title: 'Wallpaper Engine',
    category: 'IN DEVELOPMENT',
    variant: 'third',
    description:
      'A study for turning artwork into a moving desktop. The proposed integration explores how layers, motion and publishing could fit in one workflow.',
    role: 'Direction / planned integration',
    caption: 'Parallax plate / concept',
    illustration: Illustrations.wallpaper,
  },
];
export const Process = [
  {
    label: '01 / Define',
    text: 'Start with the task and the person doing it. Sketch the smallest interface that makes the next action clear.',
  },
  {
    label: '02 / Build',
    text: 'Move from Figma to a working prototype. Use AI-assisted development to try the interaction, not just draw it.',
  },
  {
    label: '03 / Verify',
    text: 'Run the real workflow, keep the evidence and refine the parts that interrupt it.',
  },
];
