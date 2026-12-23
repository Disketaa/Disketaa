import { Illustrations, Profile } from '../Content/Portfolio.ts';
import { renderIllustration } from './Illustration.ts';
export function renderHero(): string {
  return `<section class="hero"><h1 aria-label="${Profile.name}">${renderIllustration(Illustrations.word)}</h1>
<div class="intro"><span class="cross">+</span><h2>${Profile.role}</h2><p>${Profile.intro}</p></div>
<figure class="hero-art">${renderIllustration(Illustrations.hero)}<figcaption class="artnote">${Profile.heroCaption}</figcaption></figure></section>`;
}
