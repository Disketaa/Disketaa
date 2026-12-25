import type { CaseBlock } from './CaseStudies.ts';

export type Project = {
  id: string;
  number: string;
  title: string;
  category: string;
  variant: '' | 'reversed';
  overview: { icon: string; description: string; tags: readonly string[]; createdAt: string };
  blocks: readonly CaseBlock[];
};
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
    detail: 'Определяю проблему, требования и критерии результата.',
    icon: 'Search',
    tone: 'orange',
    tags: [
      { label: 'RESEARCH', icon: 'Search' },
      { label: 'SCOPE', icon: 'Expand' },
      { label: 'BASELINE', icon: 'Clock' },
    ],
  },
  {
    label: 'Наметить',
    title: 'Проектирую вручную',
    detail: 'Продумываю сценарии, логику и визуальную систему интерфейса.',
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
    detail: 'Управляю разработкой через ИИ, контролирую архитектуру и качество кода.',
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
    detail: 'Тестирую сценарии, замеряю скорость и проверяю регрессии.',
    icon: 'Check',
    tone: 'violet',
    tags: [
      { label: 'REVIEW', icon: 'Log' },
      { label: 'TEST', icon: 'Check' },
      { label: 'BENCH', icon: 'Benchmark' },
    ],
  },
] as const;

export const ProfileServices = [
  { title: 'Портфолио', icon: 'Profile', id: 1, tags: [{ label: 'CASES' }] },
  { title: 'Сайт', icon: 'Web', id: 2, tags: [{ label: 'RESPONSIVE' }] },
  { title: 'Авто\u00adматизация', icon: 'Gear', id: 3, tags: [{ label: 'WORKFLOW' }] },
  {
    title: 'Браузерное расширение',
    icon: 'Extension',
    id: 4,
    tags: [{ label: 'INTEGRATION' }],
  },
  {
    title: 'Десктопное приложение',
    icon: 'Desktop',
    id: 5,
    tags: [{ label: 'UTILITY' }],
  },
  {
    title: 'Мобильное приложение',
    icon: 'Mobile',
    id: 6,
    tags: [{ label: 'TOUCH' }],
  },
  { title: 'Интерфейс', icon: 'Interface', id: 7, tags: [{ label: 'UX' }] },
  { title: 'Дизайн-система', icon: 'Modular', id: 8, tags: [{ label: 'TOKENS' }] },
  { title: 'Прототип', icon: 'Bulb', id: 9, tags: [{ label: 'INTERACTIVE' }] },
  { title: 'Редизайн', icon: 'Palette', id: 10, tags: [{ label: 'AUDIT' }] },
  { title: 'Веб-приложение', icon: 'Code', id: 11, tags: [{ label: 'DYNAMIC' }] },
  {
    title: 'Внутренний инструмент',
    icon: 'Tool',
    id: 12,
    tags: [{ label: 'OPS' }],
  },
  { title: 'SaaS-платформа', icon: 'Cloud', id: 13, tags: [{ label: 'SERVICE' }] },
  { title: 'Дашборд', icon: 'Benchmark', id: 14, tags: [{ label: 'METRICS' }] },
  { title: 'Интерак\u00adтивная игра', icon: 'Gamepad', id: 15, tags: [{ label: 'GAMEPLAY' }] },
  { title: 'Образова\u00adтельный сервис', icon: 'Book', id: 16, tags: [{ label: 'LEARNING' }] },
  { title: 'Медиа\u00adплатформа', icon: 'Media', id: 17, tags: [{ label: 'DISCOVERY' }] },
  { title: 'ИИ-инструмент', icon: 'Robot', id: 18, tags: [{ label: 'AGENTS' }] },
  { title: 'Лендинг', icon: 'LinkArrow', id: 19, tags: [{ label: 'CONVERSION' }] },
  { title: 'MVP продукта', icon: 'Rocket', id: 20, tags: [{ label: 'LAUNCH' }] },
] as const;
