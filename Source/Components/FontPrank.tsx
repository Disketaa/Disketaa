import { useEffect, useRef, useState } from 'react';
import { getIconMaskStyle } from './IconAssets.ts';
import { hoverBlurEvents, pulseHoverBlur } from './HoverMotion.ts';
import { recordFontPrank } from './Analytics.ts';
import { milliseconds } from './MotionTokens.ts';
import { onSiteMotionReady } from './AnimationStartup.ts';

const seenKey = 'disketaa:font-prank:seen';
const question = ['Не нравится', 'пиксельный шрифт?'];
const response = ['Ну как, лучше?)'];

function hasSeen() {
  try {
    return localStorage.getItem(seenKey) === '1';
  } catch {
    return false;
  }
}

function remember() {
  try {
    localStorage.setItem(seenKey, '1');
  } catch {
    // The trigger also disconnects for browsers without storage.
  }
}

function applyFont(active: boolean) {
  document.documentElement.toggleAttribute('data-font-prank', active);
}

function PrankWords({ lines }: { lines: readonly string[] }) {
  return (
    <span>
      {lines.map((line, index) => (
        <span className="prank-line" key={line}>
          {index > 0 && <br />}
          {line.split(' ').map((word, wordIndex) => (
            <span className="prank-word" key={wordIndex}>
              {wordIndex > 0 ? ' ' : ''}
              {word}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

export function FontPrank() {
  const [visible, setVisible] = useState(false);
  const [swapped, setSwapped] = useState(false);
  const popup = useRef<HTMLElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const press = useRef<Animation | null>(null);
  const transition = useRef<Animation | null>(null);
  const fontReady = useRef<Promise<boolean> | null>(null);
  const stopTrigger = useRef<() => void>(() => undefined);
  const request = useRef(0);

  function cancelTransition() {
    transition.current?.cancel();
    transition.current = null;
    veil.current?.removeAttribute('data-active');
  }

  useEffect(() => {
    if (hasSeen() || typeof IntersectionObserver === 'undefined') return;
    const works = document.getElementById('work');
    if (!works) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section'));
    const target = sections[sections.indexOf(works) + 2];
    let pending = 0;
    const pastTarget = () =>
      target && target.getBoundingClientRect().top <= window.innerHeight * 0.5;
    function stop() {
      cancelReady();
      observer.disconnect();
      window.clearTimeout(pending);
      window.removeEventListener('scroll', continued);
      window.removeEventListener('scroll', settle);
    }
    function check() {
      pending = 0;
      if (pastTarget()) {
        stop();
        setVisible(false);
        recordFontPrank('dismissed');
      }
    }
    function continued() {
      if (!pending) pending = window.setTimeout(check, 100);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        // A restored scroll position or direct case link must not consume an unseen prompt.
        if (!entry?.isIntersecting || entry.intersectionRatio < 0.1 || pastTarget()) return;
        observer.disconnect();
        remember();
        setVisible(true);
        recordFontPrank('shown');
        // Load only after the visitor has actually reached the notification.
        fontReady.current = document.fonts.load('1em "Great Vibes"', 'АаZz').then(
          () => true,
          () => false,
        );
        if (target) {
          window.addEventListener('scroll', continued, { passive: true });
        }
      },
      { threshold: 0.1 },
    );
    const settle = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        pending = 0;
        window.removeEventListener('scroll', settle);
        observer.observe(works);
      }, 250);
    };
    // Hash navigation and restored scroll can continue after the initial motion gate.
    const cancelReady = onSiteMotionReady(() => {
      window.addEventListener('scroll', settle, { passive: true });
      settle();
    });
    stopTrigger.current = stop;
    return stop;
  }, []);

  useEffect(
    () => () => {
      request.current += 1;
      press.current?.cancel();
      cancelTransition();
      applyFont(false);
    },
    [],
  );

  async function switchFont() {
    // The current button determines the action. Ignore repeated presses until it commits.
    if (transition.current) return;
    stopTrigger.current();
    const id = ++request.current;
    const next = !swapped;
    const overlay = veil.current;
    const card = popup.current;
    const style = getComputedStyle(document.documentElement);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (card && !reduced) {
      pulseHoverBlur(card);
      press.current?.cancel();
      press.current = card.animate(
        [
          { translate: '0 0' },
          { translate: '0 ' + style.getPropertyValue('--spacing-unit').trim(), offset: 0.25 },
          { translate: '0 0' },
        ],
        {
          duration: milliseconds(style.getPropertyValue('--motion-text-blur-duration')),
          easing: 'ease-out',
        },
      );
    }
    const opaque = style.getPropertyValue('--color-background').trim();
    const blur = 'blur(' + style.getPropertyValue('--motion-veil-blur-radius').trim() + ')';
    if (overlay && !reduced) {
      overlay.setAttribute('data-active', '');
      const entering = overlay.animate(
        [
          { opacity: 0, backgroundColor: opaque, backdropFilter: blur },
          { opacity: 1, backgroundColor: opaque, backdropFilter: blur },
        ],
        {
          duration: milliseconds(style.getPropertyValue('--motion-duration-fast')),
          easing: 'ease-in-out',
          fill: 'forwards',
        },
      );
      transition.current = entering;
      try {
        await entering.finished;
      } catch {
        return;
      }
    }
    if (id !== request.current) return;
    // Never reveal a fallback font or leave the veil blocking the page on a failed load.
    let timeout = 0;
    const ready =
      !next ||
      (await Promise.race([
        fontReady.current ?? Promise.resolve(false),
        new Promise<boolean>((resolve) => {
          timeout = window.setTimeout(() => {
            resolve(false);
          }, 1500);
        }),
      ]));
    window.clearTimeout(timeout);
    if (id !== request.current) return;
    if (ready) {
      applyFont(next);
      setSwapped(next);
      recordFontPrank(next ? 'changed' : 'restored');
      if (!next) setVisible(false);
    }
    if (overlay && transition.current) {
      const entering = transition.current;
      const leaving = overlay.animate(
        [
          { opacity: 1, backgroundColor: opaque, backdropFilter: blur },
          { opacity: 1, backgroundColor: opaque, backdropFilter: blur, offset: 0.1 },
          { opacity: 1, backgroundColor: 'transparent', backdropFilter: 'blur(0px)' },
        ],
        {
          duration: milliseconds(style.getPropertyValue('--motion-veil-duration')),
          easing: 'ease',
          fill: 'forwards',
        },
      );
      transition.current = leaving;
      entering.cancel();
      leaving.onfinish = () => {
        if (transition.current === leaving) cancelTransition();
      };
    }
  }

  function toggle() {
    void switchFont();
  }

  function close() {
    stopTrigger.current();
    request.current += 1;
    cancelTransition();
    press.current?.cancel();
    applyFont(false);
    setSwapped(false);
    setVisible(false);
    remember();
    recordFontPrank('dismissed');
  }

  return (
    <>
      <div className="font-prank-veil" ref={veil} aria-hidden="true" />
      <aside
        ref={popup}
        className="font-prank pixel-corner-mask-1"
        data-visible={visible || undefined}
        data-swapped={swapped || undefined}
        inert={!visible}
        aria-label="Пасхалка со шрифтом"
      >
        <span
          className="pixel-icon prank-icon"
          style={getIconMaskStyle(swapped ? 'Unorthodox' : 'Warning')}
          aria-hidden="true"
        />
        <div className="prank-copy" role="status">
          <PrankWords key={String(swapped)} lines={swapped ? response : question} />
        </div>
        <button type="button" className="prank-close" onClick={close} aria-label="Закрыть">
          <span
            className="pixel-icon prank-close-icon"
            style={getIconMaskStyle('Close')}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          className="prank-action pixel-corner-mask-1 motion-color"
          onClick={toggle}
          {...hoverBlurEvents}
        >
          <span data-hover-blur>{swapped ? 'ВЕРНИ' : 'ПОМЕНЯТЬ'}</span>
        </button>
      </aside>
    </>
  );
}
