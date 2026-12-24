import type { CaseBlock } from './CaseStudies.ts';

export type Illustration = {
  file: string;
  width: number;
  height: number;
  alt: string;
  viewBoxY?: number;
};
export type Project = {
  id: string;
  number: string;
  title: string;
  category: string;
  variant: '' | 'reversed';
  overview: { icon: string; description: string; tags: readonly string[]; createdAt: string };
  blocks: readonly CaseBlock[];
};
export const Illustrations = {
  word: { file: 'Wordmark', width: 768, height: 334, viewBoxY: -156, alt: '' },
  hero: { file: 'FoldedField', width: 1000, height: 310, alt: 'Складчатая форма из штрихов' },
  apricot: {
    file: 'Apricot',
    width: 1000,
    height: 600,
    alt: 'Полутоновое изображение абрикоса с листом',
  },
  bezdna: {
    file: 'Bezdna',
    width: 1000,
    height: 600,
    alt: 'Переплетённая монохромная звуковая волна',
  },
} satisfies Record<string, Illustration>;
export const Profile = {
  name: 'Disketaa',
  github: 'https://github.com/Disketaa',
};
export const Projects: readonly Project[] = [
  {
    id: 'apricot',
    number: '01',
    title: 'Apricot',
    overview: {
      icon: 'Apricot',
      description: 'Автоматизирует обработку фотографий.',
      tags: ['Desktop', 'Automation'],
      createdAt: '2026-12-15', // Git root commit 7f1bc5be69b75ef6ec740d9064845c167ab056d5.
    },
    category: 'ПРИЛОЖЕНИЕ',
    variant: '',
    blocks: [
      {
        kind: 'image',
        source: { kind: 'illustration', illustration: Illustrations.apricot },
        figureNumber: '01',
        caption: 'Полутоновый абрикос / обработка фото',
        note: 'Иллюстрация',
      },
      {
        kind: 'text',
        text: 'Инструмент для пакетной ретуши: применяет шаблон к серии фотографий, помогает проверить результат и сохраняет оригиналы.',
        label: 'Дизайн продукта + разработка',
      },
    ],
  },
  {
    id: 'bezdna',
    number: '02',
    title: 'Bezdna',
    overview: {
      icon: 'Bezdna',
      description: 'Помогает открывать новую музыку.',
      tags: ['Desktop', 'Music'],
      createdAt: '2026-11-26', // Git root commit f7297d30d5ab1f1dedc8cb6e70d70afbea4365b7.
    },
    category: 'МУЗЫКАЛЬНЫЙ ПОИСК',
    variant: 'reversed',
    blocks: [
      {
        kind: 'image',
        source: { kind: 'illustration', illustration: Illustrations.bezdna },
        figureNumber: '02',
        caption: 'Ландшафт частот / обложка',
        note: 'Иллюстрация',
      },
      {
        kind: 'text',
        text: 'Интерфейс для музыкального поиска: от одного трека к следующему. Поиск, обложки и очередь воспроизведения объединены общей визуальной системой.',
        label: 'Интерфейс + взаимодействие',
      },
    ],
  },
  {
    id: 'unorthodox',
    number: '03',
    title: 'Unorthodox',
    overview: {
      icon: 'Unorthodox',
      description: 'Соревнование в оригинальности ответов.',
      tags: ['Web', 'Party Game'],
      createdAt: '2026-09-30', // Git root commit 51960bbb7099412ea088834f4cca736e48930780.
    },
    category: 'ИГРА ДЛЯ КОМПАНИИ',
    variant: '',
    blocks: [],
  },
];
export const ProfileSteps = [
  {
    label: 'Разобрать',
    title: 'Начинаю с задачи',
    detail: 'Определяю проблему и требования. Замеряю исходное состояние, нахожу узкие места.',
    icon: 'Search',
    tone: 'orange',
    tags: [
      { label: 'BENCH', icon: 'Benchmark' },
      { label: 'TRACE', icon: 'Log' },
      { label: 'OPTIMIZE', icon: 'Expand' },
    ],
  },
  {
    label: 'Наметить',
    title: 'Проектирую вручную',
    detail: 'Продумываю логику и интерфейс, собираю дизайн из компонентов и общих токенов.',
    icon: 'Move',
    tone: 'blue',
    tags: [
      { label: 'COMPONENTS', icon: 'Modular' },
      { label: 'TOKENS', icon: 'Palette' },
      { label: 'REUSE', icon: 'Repeat' },
    ],
  },
  {
    label: 'Сделать',
    title: 'Собираю по частям',
    detail:
      'Управляю разработкой через ИИ, устраняю дублирование и поддерживаю структуру кода линтерами и форматтерами.',
    icon: 'Palette',
    tone: 'green',
    tags: [
      { label: 'LINT', icon: 'Bug' },
      { label: 'FORMAT', icon: 'Ruler' },
      { label: 'DEDUP', icon: 'Merge' },
    ],
  },
  {
    label: 'Проверить',
    title: 'Проверяю сам',
    detail:
      'Провожу ревью, тестирую изменения и проверяю, что старые сценарии продолжают работать.',
    icon: 'Check',
    tone: 'violet',
    tags: [
      { label: 'REVIEW', icon: 'Search' },
      { label: 'TEST', icon: 'Check' },
      { label: 'REGRESSION', icon: 'Warning' },
    ],
  },
] as const;
