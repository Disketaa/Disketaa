import { Profile, Navigation, Projects } from '../Content/Portfolio.ts';
export function Header() {
  return (
    <header className="top">
      <div className="edition mono">
        <i className="square" /> D / K <span className="year">— PORTFOLIO, 2026</span>
      </div>
      <nav aria-label="Main">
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
    <footer id="contact" className="end" data-timeline-label="Contact">
      <div className="ruler" />
      <p className="mono">{String(Projects.length + 2).padStart(2, '0')} / CONTACT</p>
      <h2 className="pixel-text">Let’s build.</h2>
      <a className="contact-link" href={Profile.github} target="_blank" rel="noopener noreferrer">
        <span className="pixel-text">Find me on GitHub</span> <span>↗</span>
      </a>
      <div className="footer-meta">
        <span>DISKETAA / SELECTED WORK</span>
        <a className="textlink" href="#top">
          BACK TO TOP ↑
        </a>
      </div>
    </footer>
  );
}
