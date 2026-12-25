import { useEffect, useRef } from 'react';
import { ContactChannels } from '../Content/Contact.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { getTagToneStyle } from './TagTone.ts';
import { hoverBlurEvents } from './HoverMotion.ts';

export function ContactButtons() {
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    // Pixel masks have exact integer dimensions. Snap their layout origin too, only on layout changes.
    const icons = Array.from(
      grid.querySelectorAll<HTMLElement>('.contact-button-icon, .contact-button-arrow'),
    );
    function snapIcons() {
      const dpr = devicePixelRatio;
      const positions = icons.map((icon) => {
        const rect = icon.getBoundingClientRect();
        const x = rect.left - (Number.parseFloat(icon.style.left) || 0) + scrollX;
        const y = rect.top - (Number.parseFloat(icon.style.top) || 0) + scrollY;
        return { icon, left: Math.round(x * dpr) / dpr - x, top: Math.round(y * dpr) / dpr - y };
      });
      positions.forEach(({ icon, left, top }) => {
        icon.style.left = String(left) + 'px';
        icon.style.top = String(top) + 'px';
      });
    }
    let disposed = false;
    const resize = new ResizeObserver(snapIcons);
    resize.observe(grid);
    const main = grid.closest('main');
    if (main) resize.observe(main);
    snapIcons();
    void document.fonts.ready.then(() => {
      if (!disposed) snapIcons();
    });

    return () => {
      disposed = true;
      resize.disconnect();
    };
  }, []);
  return (
    <div className="contact-buttons" ref={gridRef}>
      {ContactChannels.map(({ id, label, caption, icon, tone, href }) => {
        const body = (
          <>
            <span
              className="contact-button-surface pixel-corner-mask-1 motion-color"
              aria-hidden="true"
            />
            <span
              className="contact-button-icon pixel-icon motion-color"
              aria-hidden="true"
              style={getIconMaskStyle(icon)}
            />
            <span className="contact-button-label motion-color" data-hover-blur>
              {label}
            </span>
            <span
              className="contact-button-arrow pixel-icon motion-color"
              aria-hidden="true"
              style={getIconMaskStyle('LinkArrow')}
            />
            <span className="contact-button-caption motion-color">
              {caption[0]} <br />
              {caption[1]}
            </span>
          </>
        );
        const style = getTagToneStyle(tone);
        const external = href?.startsWith('https:');
        const className = 'contact-button motion-color';
        return href ? (
          <a
            key={id}
            className={className}
            style={style}
            {...hoverBlurEvents}
            href={href}
            data-analytics-contact={id}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
          >
            {body}
          </a>
        ) : (
          <div
            key={id}
            className={className}
            style={style}
            aria-disabled="true"
            title="Адрес пока не задан"
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}
