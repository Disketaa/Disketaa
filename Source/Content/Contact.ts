import { Profile } from './Portfolio.ts';
import type { TagTone } from '../Components/TagTone.ts';

export const ContactChannels: readonly {
  id: 'telegram' | 'email' | 'github' | 'resume';
  label: string;
  caption: readonly [string, string];
  icon: string;
  tone: TagTone;
  href?: string;
}[] = [
  {
    id: 'telegram',
    label: 'Telegram',
    caption: ['Написать', 'мне'],
    icon: 'Telegram',
    tone: 'blue',
    href: 'https://t.me/Disketaa',
  },
  {
    id: 'email',
    label: 'Email',
    caption: ['Обсудить', 'проект'],
    icon: 'Mail',
    tone: 'red',
    href: 'mailto:duubknight@gmail.com',
  },
  {
    id: 'github',
    label: 'GitHub',
    caption: ['Посмотреть', 'код'],
    icon: 'Github',
    tone: 'violet',
    href: Profile.github,
  },
  {
    id: 'resume',
    label: 'Резюме',
    caption: ['Опыт и', 'навыки'],
    icon: 'Application',
    tone: 'green',
  },
];
