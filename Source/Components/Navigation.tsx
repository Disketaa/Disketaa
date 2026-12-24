import { Profile, Navigation, Projects } from '../Content/Portfolio.ts';
export function Header() {
  return (
    <header className="top">
      <div className="edition mono">
        <i className="square" /> D / K <span className="year">— ПОРТФОЛИО, 2026</span>
      </div>
      <nav aria-label="Основная навигация">
        {Navigation.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
export function Footer() {
  return (
    <footer id="contact" className="end" data-timeline-label="Контакты">
      <div className="ruler" />
      <p className="mono">{String(Projects.length + 2).padStart(2, '0')} / КОНТАКТЫ</p>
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
