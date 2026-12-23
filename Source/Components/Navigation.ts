import { Profile, Navigation } from '../Content/Portfolio.ts';
export function renderHeader(): string {
  return `<header class="top"><div class="edition mono"><i class="square"></i> D / K <span class="year">— PORTFOLIO, 2026</span></div><nav aria-label="Main">${Navigation.map((link) => `<a href="${link.href}">${link.label}</a>`).join('')}</nav></header>`;
}
export function renderFooter(): string {
  return `<footer id="contact" class="end"><div class="ruler"></div><p class="mono">06 / CONTACT</p><h2>Let’s build.</h2><a class="contact-link" href="${Profile.github}" target="_blank" rel="noopener noreferrer">Find me on GitHub <span>↗</span></a><div class="footer-meta"><span>DISKETAA / SELECTED WORK</span><a class="textlink" href="#top">BACK TO TOP ↑</a></div></footer>`;
}
