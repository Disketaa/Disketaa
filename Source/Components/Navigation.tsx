import { SectionDivider } from './SectionDivider.tsx';
import { FooterRays } from './FooterRays.tsx';
import { Profile } from '../Content/Portfolio.ts';
const contactLabel = 'Контакты';

export function Footer() {
  return (
    <footer id="contact" className="end section-start" data-timeline-label={contactLabel}>
      <FooterRays />
      <SectionDivider label={contactLabel} />
      <h2 className="pixel-text">Сделаем вместе.</h2>
      <a className="contact-link" href={Profile.github} target="_blank" rel="noopener noreferrer">
        <span className="pixel-text">Мой профиль на GitHub</span> <span>↗</span>
      </a>
      <div className="footer-meta">
        <span>DISKETAA / ИЗБРАННЫЕ РАБОТЫ</span>
        <a className="textlink" href="#top">
          НАВЕРХ ↑
        </a>
      </div>
    </footer>
  );
}
