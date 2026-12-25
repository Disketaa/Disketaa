import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { useEffect, useRef } from 'react';
import { observeStepMotion } from './StepMotion.ts';
import { ProfileSteps } from '../Content/Portfolio.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { PixelTagList } from './PixelTags.tsx';

import { ProfileGallery } from './ProfileGallery.tsx';

const profileLabel = 'Профиль';

export function ProfileSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const stop = observeStepMotion(section, (_visible, running) => {
      section.toggleAttribute('data-profile-motion', running);
    });
    return () => {
      stop();
      section.removeAttribute('data-profile-motion');
    };
  }, []);
  return (
    <section
      className="profile section-start"
      ref={sectionRef}
      id="profile"
      data-timeline-label={profileLabel}
      aria-labelledby="profile-title"
    >
      <SectionDivider label={profileLabel} />
      <div className="profile-title section-heading section-heading-row">
        <h2 id="profile-title" className="section-title" data-shelves-reveal="">
          Не в один
          <br />
          <HeadingText>промпт.</HeadingText>
        </h2>
        <span className="mono">Рабочий метод / 01-04</span>
      </div>
      <ol className="profile-steps">
        {ProfileSteps.map(({ label, title, detail, icon, tone, tags }, index) => (
          <li key={label} className="profile-step">
            <span className="profile-connection" aria-hidden="true" />
            <span className="profile-number">{String(index + 1).padStart(2, '0')}</span>
            <span className="profile-label mono">
              {label}
              <span
                className="profile-icon pixel-icon"
                aria-hidden="true"
                style={getIconMaskStyle(icon)}
              />
            </span>
            <h3>
              <HeadingText>{title}</HeadingText>
            </h3>
            <p>{detail}</p>
            <PixelTagList items={tags} tone={tone} className="mono" />
          </li>
        ))}
      </ol>
      <ProfileGallery />
    </section>
  );
}
