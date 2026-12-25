import { Profile } from './Portfolio.ts';
import type { TagTone } from '../Components/TagTone.ts';

export const ContactChannels: readonly {
  label: string;
  caption: readonly [string, string];
  icon: string;
  tone: TagTone;
  href?: string;
}[] = [
  {
    label: 'Telegram',
    caption: ['Написать', 'мне'],
    icon: 'Telegram',
    tone: 'blue',
    href: 'https://t.me/Disketaa',
  },
  {
    label: 'Email',
    caption: ['Обсудить', 'проект'],
    icon: 'Mail',
    tone: 'red',
    href: 'mailto:duubknight@gmail.com',
  },
  {
    label: 'GitHub',
    caption: ['Посмотреть', 'код'],
    icon: 'Github',
    tone: 'violet',
    href: Profile.github,
  },
  { label: 'Резюме', caption: ['Опыт и', 'навыки'], icon: 'Application', tone: 'green' },
];
