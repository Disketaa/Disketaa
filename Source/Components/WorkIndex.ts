import { Projects } from '../Content/Portfolio.ts';
export function renderWorkIndex(): string {
  const entries = [
    ...Projects.map((project) => ({
      id: project.id,
      title: project.title,
      number: project.number,
    })),
    { id: 'pixels', title: 'Pixel & game studies', number: '04' },
  ];
  return `<section class="index" id="work" aria-label="Index"><p class="eyebrow">01—04 &nbsp; / &nbsp; INDEX OF WORK</p>${entries.map((entry) => `<a href="#${entry.id}"><span class="mono">${entry.number}</span><strong>${entry.title}</strong><span class="arr">↘</span></a>`).join('')}</section>`;
}
