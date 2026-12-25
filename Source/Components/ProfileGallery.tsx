import { HeadingText } from './HeadingText.tsx';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { observeGalleryDrag } from './ProfileGalleryDrag.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { PixelTagList } from './PixelTags.tsx';
import { hoverBlurEvents } from './HoverMotion.ts';
import waveAtlas from '../Assets/DriftWaveAtlas.png';
import vaseAtlas from '../Assets/DriftVaseAtlas.png';
import { ProfileServices } from '../Content/Portfolio.ts';
import { SectionDivider } from './SectionDivider.tsx';

import { ProfileGalleryLayout } from './ProfileGalleryLayout.ts';

type Service = (typeof ProfileServices)[number];
const { cards, rowCount } = ProfileGalleryLayout;
const galleryStyle = { '--layout-gallery-row-count': rowCount } as CSSProperties;
const artStyles = new Map(
  cards.flatMap(({ tile }) =>
    tile.kind === 'art'
      ? [
          [
            tile,
            {
              backgroundImage: 'url(' + (tile.atlas === 'wave' ? waveAtlas : vaseAtlas) + ')',
              backgroundPosition: tile.position,
            },
          ] as const,
        ]
      : [],
  ),
);

function ServiceContent({ service }: { service: Service }) {
  const icon = getIconMaskStyle(service.icon);
  return (
    <>
      {icon && (
        <span
          className="pixel-icon profile-gallery-icon motion-color"
          aria-hidden="true"
          style={icon}
        />
      )}
      <span className="motion-color" data-hover-blur>
        <HeadingText>{service.title}</HeadingText>
      </span>
      <PixelTagList
        className="profile-gallery-tag motion-color"
        items={service.tags}
        showTitle={false}
      />
      <span className="profile-gallery-number motion-color" aria-hidden="true">
        {String(service.id).padStart(2, '0')}
      </span>
    </>
  );
}

export function ProfileGallery() {
  const host = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  // Keep the cold document free of hidden repeated cards. Prepare once before entry.
  useEffect(() => {
    const element = host.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const prepare = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !reduced.matches) {
          setMounted(true);
          prepare.disconnect();
          reduced.removeEventListener('change', sync);
        }
      },
      { rootMargin: '480px' },
    );
    function sync() {
      if (reduced.matches) prepare.disconnect();
      else if (element) prepare.observe(element);
    }
    sync();
    reduced.addEventListener('change', sync);
    return () => {
      prepare.disconnect();
      reduced.removeEventListener('change', sync);
    };
  }, []);
  useEffect(() => {
    if (!mounted) return;
    const element = host.current;
    if (!element) return;
    const track = element.querySelector<HTMLElement>('.profile-gallery-track');
    if (!track || !slider.current) return;
    return observeGalleryDrag(element, track, slider.current);
  }, [mounted]);
  return (
    <div className="profile-gallery-section">
      <SectionDivider />
      <div className="section-intro">
        <h2>
          <HeadingText>Что могу создать.</HeadingText>
        </h2>
        <p>От интерфейса до работающего цифрового продукта.</p>
      </div>
      <div
        ref={host}
        className="profile-gallery-window pixel-corner-mask-1"
        style={galleryStyle}
        data-gallery-mounted={mounted || undefined}
      >
        {mounted && (
          <div className="profile-gallery-perspective" aria-hidden="true">
            <div className="profile-gallery-wall">
              <div className="profile-gallery-track">
                {[0, 1].map((period) => (
                  <div className="profile-gallery-group" key={period}>
                    {cards.map(({ tile, row, column }, index) => (
                      <div
                        className="profile-gallery-card pixel-corner-mask-1 motion-color"
                        key={index}
                        data-drift-surface={
                          tile.kind === 'service' && (row + column) % 2 ? 'media' : undefined
                        }
                        data-drift-art={tile.kind === 'art' || undefined}
                        data-drift-row={row % 3}
                        {...(tile.kind === 'service' ? hoverBlurEvents : {})}
                      >
                        {tile.kind === 'service' ? (
                          <ServiceContent service={tile.service} />
                        ) : (
                          <span
                            className="profile-gallery-art"
                            data-drift-atlas={tile.atlas}
                            aria-hidden="true"
                            style={artStyles.get(tile)}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <ul className="profile-gallery-static" aria-label="Услуги">
          {ProfileServices.map((service) => (
            <li
              className="profile-gallery-card pixel-corner-mask-1 motion-color"
              key={service.id}
              {...hoverBlurEvents}
            >
              <ServiceContent service={service} />
            </li>
          ))}
        </ul>
      </div>
      {mounted && (
        <input
          ref={slider}
          className="profile-gallery-scrollbar"
          type="range"
          min={0}
          max={1000}
          defaultValue={0}
          aria-label="Прокрутка галереи"
        />
      )}
    </div>
  );
}
