import { Projects } from '../Content/Portfolio.ts';
import { renderChapter } from './Chapter.ts';
import { renderHero } from './Hero.ts';
import { renderHeader, renderFooter } from './Navigation.ts';
import { renderPixelStudies, renderPractice } from './Practice.ts';
import { renderWorkIndex } from './WorkIndex.ts';
export function renderPortfolio(): string {
  return `<a class="skip" href="#work">Skip to selected work</a><main class="frame" id="top">${renderHeader()}${renderHero()}${renderWorkIndex()}${Projects.map(renderChapter).join('')}${renderPixelStudies()}${renderPractice()}${renderFooter()}</main>`;
}
