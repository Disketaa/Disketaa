export const practiceHeading = 'Качество реализации.';
export const practiceEyebrow = '04 / МОЙ ПОДХОД';
export const practiceLabel = 'Мой подход';

export const engineeringTopics = [
  {
    id: 'modularity',
    tone: 'blue',
    icon: 'Modular',
    number: '01',
    title: 'Модульность',
    description: 'Собираю интерфейсы из переиспользуемых компонентов и общих дизайн-токенов.',
    meta: [
      { label: 'COMPONENTS', icon: 'Modular' },
      { label: 'TOKENS', icon: 'Palette' },
      { label: 'REUSE', icon: 'Repeat' },
    ],
  },
  {
    id: 'clean-code',
    tone: 'green',
    icon: 'Code',
    number: '02',
    title: 'Чистота кода',
    description:
      'Устраняю дублирование, поддерживаю структуру кода с помощью линтеров и форматтеров.',
    meta: [
      { label: 'LINT', icon: 'Bug' },
      { label: 'FORMAT', icon: 'Ruler' },
      { label: 'DEDUP', icon: 'Merge' },
    ],
  },
  {
    id: 'performance',
    tone: 'orange',
    icon: 'Benchmark',
    number: '03',
    title: 'Производительность',
    description: 'Нахожу узкие места и оптимизирую по результатам замеров, а не по ощущениям.',
    meta: [
      { label: 'BENCH', icon: 'Benchmark' },
      { label: 'TRACE', icon: 'Log' },
      { label: 'OPTIMIZE', icon: 'Expand' },
    ],
  },
  {
    id: 'quality',
    tone: 'violet',
    icon: 'Cross',
    number: '04',
    title: 'Контроль качества',
    description:
      'Провожу ревью, тестирую изменения и проверяю, что старые сценарии продолжают работать.',
    meta: [
      { label: 'REVIEW', icon: 'Search' },
      { label: 'TEST', icon: 'Check' },
      { label: 'REGRESSION', icon: 'Warning' },
    ],
  },
] as const;

export type EngineeringTopic = (typeof engineeringTopics)[number];
