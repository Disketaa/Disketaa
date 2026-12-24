import type { Illustration } from './Portfolio.ts';

type TextBlock = { kind: 'text'; text: string; label?: string };

export type ImageBlock = {
  kind: 'image';
  source:
    | { kind: 'illustration'; illustration: Illustration }
    | { kind: 'raster'; src: string; alt: string; width?: number; height?: number };
  caption?: string;
  figureNumber?: string;
  note?: string;
};

type VideoBlock = {
  kind: 'video';
  src: string;
  label: string;
  poster?: string;
  width?: number;
  height?: number;
  caption?: string;
  captions?: { src: string; lang: string; label: string };
};

type GalleryBlock = { kind: 'gallery'; images: readonly ImageBlock[]; caption?: string };

type BeforeAfterBlock = {
  kind: 'beforeAfter';
  before: ImageBlock;
  after: ImageBlock;
  caption?: string;
};

type MetricsBlock = {
  kind: 'metrics';
  items: readonly { label: string; value: string; source?: string }[];
  caption?: string;
};

type CaptionBlock = { kind: 'caption'; text: string };

export type CaseBlock =
  | TextBlock
  | ImageBlock
  | VideoBlock
  | GalleryBlock
  | BeforeAfterBlock
  | MetricsBlock
  | CaptionBlock;

type CaseSectionKind = 'problem' | 'context' | 'solution' | 'process' | 'implementation' | 'result';

export type CaseStudy = {
  title: string;
  slug: string;
  sections?: Partial<Record<CaseSectionKind, readonly CaseBlock[]>>;
};

// Planned cases are identities only until their content is supplied.
export const caseStudies: readonly CaseStudy[] = [
  { title: 'Apricot', slug: 'apricot' },
  { title: 'Bezdna', slug: 'bezdna' },
  { title: 'Unorthodox', slug: 'unorthodox' },
  { title: 'English', slug: 'english' },
  { title: 'GeorgianWriter', slug: 'georgianwriter' },
];
