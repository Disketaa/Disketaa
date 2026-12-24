import { Projects } from '../Content/Portfolio.ts';
import { Chapter } from './Chapter.tsx';
import { Hero } from './Hero.tsx';
import { Header, Footer } from './Navigation.tsx';
import { Practice } from './Practice.tsx';
import { WorkIndex } from './WorkIndex.tsx';
import { ScrollTimeline } from './ScrollTimeline.tsx';
export function Portfolio() {
  return (
    <>
      <svg
        className="pixel-filter-definitions"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id="pixel-crisp" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncA type="discrete" tableValues="0 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <a className="skip" href="#work">
        Skip to selected work
      </a>
      <main className="frame" id="top">
        <Header />
        <Hero />
        <WorkIndex />
        {Projects.map((project) => (
          <Chapter key={project.id} project={project} />
        ))}
        <Practice />
        <Footer />
      </main>
      <ScrollTimeline />
    </>
  );
}
