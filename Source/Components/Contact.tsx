import { SectionDivider } from './SectionDivider.tsx';
import { ContactRays } from './ContactRays.tsx';
import { Profile } from '../Content/Portfolio.ts';
const contactLabel = 'Контакты';

export function Contact() {
  return (
    <section id="contact" className="end section-start" data-timeline-label={contactLabel}>
      <ContactRays />
      <SectionDivider label={contactLabel} />
      <h2 className="pixel-text">Сделаем вместе.</h2>
      <a className="contact-link" href={Profile.github} target="_blank" rel="noopener noreferrer">
        <span className="pixel-text">Мой профиль на GitHub</span> <span>↗</span>
      </a>
    </section>
  );
}
