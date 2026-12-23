import { Illustrations, Profile, Process } from '../Content/Portfolio.ts';
import { renderIllustration } from './Illustration.ts';
export function renderPixelStudies(): string {
  return `<section class="atlas" id="pixels"><div class="mono">04 / FIELD NOTES</div><h2>Pixel studies.</h2><figure class="plate">${renderIllustration(Illustrations.pixels)}</figure><p>${Profile.pixels}</p></section>`;
}
export function renderPractice(): string {
  return `<section id="practice" class="colophon"><div class="ruler"></div><div class="sect-label mono"><b>05 / PRACTICE</b><span>Independent work</span></div><h2>From idea<br>to interface.</h2><div class="about"><p>${Profile.about}</p><div class="method">${Process.map((step, index) => `<details${index === 0 ? ' open' : ''}><summary>${step.label}</summary><p class="answer">${step.text}</p></details>`).join('')}</div></div></section>`;
}
