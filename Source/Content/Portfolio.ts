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
  blocks: readonly CaseBlock[];
};
export const Illustrations = {
  word: { file: 'Wordmark', width: 768, height: 190, viewBoxY: -12, alt: '' },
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
export const Navigation = [
  { href: '#work', label: 'Работы' },
  { href: '#practice', label: 'Подход' },
  { href: '#contact', label: 'Контакты ↗' },
];
export const Projects: readonly Project[] = [
  {
    id: 'apricot',
    number: '01',
    title: 'Apricot',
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
  ['Разобрать', 'Найти задачу', 'Контекст и ограничения.'],
  ['Наметить', 'Собрать макет', 'Композиция и состояния.'],
  ['Сделать', 'Оживить прототип', 'Компоненты и поведение.'],
  ['Проверить', 'Сверить результат', 'Регрессии и замеры.'],
] as const;
