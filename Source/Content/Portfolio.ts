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
  role: ['Продуктовый дизайнер', 'и разработчик'] as const,
  intro: 'Проектирую интерфейсы, рисую пиксели и создаю инструменты под реальные рабочие задачи.',
  heroCaption: 'Исследование формы / складчатое поле',
  about:
    'Я Disketaa. Работаю на стыке визуального дизайна и разработки. Проверяю идеи в прототипах, чтобы понять, какие из них действительно работают.',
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
export const Process = [
  {
    label: '01 / Задача',
    text: 'Начинаю с задачи и человека, который её решает. Нахожу простой интерфейс, в котором следующий шаг понятен.',
  },
  {
    label: '02 / Создание',
    text: 'Перехожу от Figma к рабочему прототипу. С помощью ИИ проверяю взаимодействие на практике, а не только на макете.',
  },
  {
    label: '03 / Проверка',
    text: 'Проверяю реальный рабочий процесс, фиксирую результаты и улучшаю всё, что мешает работе.',
  },
];

export const ProfileSteps = [
  ['Разобрать', 'Начинаю с задачи', 'Определяю проблему и требования.', 'Search'],
  ['Наметить', 'Проектирую вручную', 'Продумываю логику и интерфейс.', 'Move'],
  ['Сделать', 'Собираю по частям', 'Управляю разработкой через ИИ.', 'Palette'],
  ['Проверить', 'Проверяю сам', 'Тестирую, измеряю, исправляю.', 'Check'],
] as const;
