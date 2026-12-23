import type { Project } from '../Content/Portfolio.ts';
import { renderIllustration } from './Illustration.ts';
export function renderChapter(project: Project): string {
  return `<section class="chapter ${project.variant}" id="${project.id}">
  <span class="serial mono">DK / SECTION ${project.number}</span>
  <div class="sect-label mono"><b>${project.number} / ${project.category}</b><span class="minor">DISKETAA — SELECTED WORK</span></div>
  <h2 class="name">${project.title}</h2>
  <figure><div class="plate">${renderIllustration(project.illustration)}</div><figcaption class="caption"><span>FIG. ${project.number} / ${project.caption}</span><span class="dim2">Illustrated preview</span></figcaption></figure>
  <div class="detail"><span class="label">${project.role}</span><p>${project.description}</p></div></section>`;
}
