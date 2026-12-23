import { Profile, Navigation } from '../Content/Portfolio.ts';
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
    <footer id="contact" className="end">
      <div className="ruler" />
      <p className="mono">06 / CONTACT</p>
      <h2>Let’s build.</h2>
      <a className="contact-link" href={Profile.github} target="_blank" rel="noopener noreferrer">
        Find me on GitHub <span>↗</span>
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
