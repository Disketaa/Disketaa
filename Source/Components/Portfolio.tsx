import type { CSSProperties } from 'react';
import { Projects } from '../Content/Portfolio.ts';
import { Chapter } from './Chapter.tsx';
import { Hero } from './Hero.tsx';
import { Contact } from './Contact.tsx';
import { Activity } from './Activity.tsx';
import { ProfileSection } from './Profile.tsx';
import { WorkIndex } from './WorkIndex.tsx';
import { ScrollTimeline } from './ScrollTimeline.tsx';
import { PixelScanner } from './PixelScanner.tsx';
import { TextAnimations } from './TextAnimations.tsx';
import { FontPrank } from './FontPrank.tsx';

const contentStyle: CSSProperties = { position: 'relative', zIndex: 1 };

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
      <PixelScanner />
      <TextAnimations />
      <a className="skip" href="#work">
        Перейти к избранным работам
      </a>
      <main className="frame" id="top" style={contentStyle}>
        <Hero />
        <WorkIndex />
        {Projects.map((project) => (
          <Chapter key={project.id} project={project} />
        ))}
        <ProfileSection />
        <Activity />
        <Contact />
      </main>
      <ScrollTimeline />
      <FontPrank />
    </>
  );
}
