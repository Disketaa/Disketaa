import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import {
  activity,
  summarizeActivityDays,
  formatActivityNumber,
  formatActivityDate,
} from '../Content/Activity.ts';
import { getIconMaskStyle, getIconUrl } from './IconAssets.ts';
import { ActivityCalendar } from './ActivityCalendar.tsx';
import { ActivityWave } from './ActivityWave.tsx';
import { observeStepMotion } from './StepMotion.ts';
import { getTagToneStyle } from './TagTone.ts';
import type { TagTone } from './TagTone.ts';

const activityLabel = 'Активность';
const calendarStats = summarizeActivityDays(activity.days);
const calendarMetrics = [
  {
    label: 'Активных дней',
    value: calendarStats.activeDays,
    note: 'За 12 месяцев.',
    tone: 'green' as const,
  },
  {
    label: 'Рекордная серия',
    value: calendarStats.longestStreak,
    note: 'Дней подряд.',
    tone: 'orange' as const,
  },
];
const profileMetrics = [
  {
    label: 'Контрибуции',
    value: activity.contributions,
    note: 'Календарь GitHub / 12 мес.',
  },
  { label: 'Репозитории', value: activity.publicRepositories, note: 'Собственные публичные.' },
];

function DateValue({ value, short = false }: { value: string | null; short?: boolean }) {
  return value ? <time dateTime={value}>{formatActivityDate(value, short)}</time> : <span>—</span>;
}
function GitHubLink() {
  return (
    <a
      className="activity-profile-link motion-color"
      href={activity.profileUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>Disketaa / GitHub</span>
      <span
        className="pixel-icon activity-link-icon"
        aria-hidden="true"
        style={getIconMaskStyle('LinkArrow')}
      />
    </a>
  );
}
function AnimatedCount({ value }: { value: number | null }) {
  return (
    <span className="activity-animated-count" aria-label={formatActivityNumber(value)}>
      <span className="activity-counter-reserve" aria-hidden="true">
        {formatActivityNumber(value)}
      </span>
      <span data-activity-count={value ?? undefined} aria-hidden="true">
        {formatActivityNumber(value)}
      </span>
    </span>
  );
}

function useActivityCountUp(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      section.hasAttribute('data-count-played') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const counters = Array.from(
      section.querySelectorAll<HTMLElement>('[data-activity-count]'),
      (element) => {
        const value = Number(element.dataset.activityCount);
        return {
          element,
          value,
          text: element.firstChild instanceof Text ? element.firstChild : null,
          displayed: value,
        };
      },
    );
    const styles = getComputedStyle(document.documentElement);
    const durationToken = styles.getPropertyValue('--motion-wordmark-duration').trim();
    const duration =
      2 * Number.parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(duration) || duration <= 0 || !counters.length) return;
    type Counter = (typeof counters)[number];
    const show = (counter: Counter, value: number) => {
      if (counter.displayed === value) return;
      counter.displayed = value;
      const formatted = formatActivityNumber(value);
      if (counter.text) counter.text.data = formatted;
      else counter.element.textContent = formatted;
    };
    let played = false;
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let blurs: Animation[] = [];
    const finish = () => {
      cancelAnimationFrame(frame);
      for (const blur of blurs) blur.cancel();
      for (const counter of counters) show(counter, counter.value);
    };
    const tick = (now: number) => {
      // Keep late frames from jumping over the visible final deceleration.
      elapsed = Math.min(duration, elapsed + Math.min(50, Math.max(0, now - (previous ?? now))));
      previous = now;
      const progress = elapsed / duration;
      for (const blur of blurs) blur.currentTime = elapsed;
      const eased = 1 - (1 - progress) ** 2.5;
      for (const counter of counters)
        show(counter, progress === 1 ? counter.value : Math.floor(counter.value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    const stop = observeStepMotion(section, (_visible, running) => {
      if (!running) {
        if (played) finish();
        return;
      }
      if (played) return;
      played = true;
      section.setAttribute('data-count-played', '');
      blurs = counters.map((counter) => {
        show(counter, 0);
        const { element } = counter;
        const blur = element.animate(
          [
            { filter: 'blur(var(--motion-text-blur-radius))', opacity: 0.5 },
            { filter: 'blur(0px)', opacity: 1 },
          ],
          { duration, easing: 'ease-out' },
        );
        blur.pause();
        blur.currentTime = 0;
        return blur;
      });
      frame = requestAnimationFrame(tick);
    });
    return () => {
      stop();
      finish();
    };
  }, [sectionRef]);
}

function CommitCount() {
  const value = activity.commits;
  return (
    <h2
      id="activity-title"
      className="section-title section-title-compact activity-title"
      aria-label={formatActivityNumber(value) + ' публичных коммитов за 12 месяцев'}
    >
      <span className="activity-commit-count" aria-hidden="true">
        <AnimatedCount value={value} />
      </span>
      <br />
      <span>
        <HeadingText>коммитов за год.</HeadingText>
      </span>
    </h2>
  );
}
function Heading() {
  return (
    <>
      <SectionDivider label={activityLabel} />
      <div className="activity-heading section-heading section-heading-row">
        <CommitCount />
        <GitHubLink />
      </div>
    </>
  );
}
function ActivityMetrics({
  metrics,
}: {
  metrics: readonly { label: string; value: number | null; note: string; tone?: TagTone }[];
}) {
  return (
    <dl className="activity-metrics">
      {metrics.map((metric) => (
        <div className="activity-metric" key={metric.label}>
          <dt className="mono">{metric.label}</dt>
          <dd
            className="activity-metric-value"
            data-tone={metric.tone}
            style={getTagToneStyle(metric.tone)}
          >
            <AnimatedCount value={metric.value} />
          </dd>
          <dd className="activity-metric-note">{metric.note}</dd>
        </div>
      ))}
    </dl>
  );
}
function Period() {
  return (
    <span className="mono activity-period">
      {activity.period ? (
        <>
          <DateValue value={activity.period.from} short /> —{' '}
          <DateValue value={activity.period.to} short />
        </>
      ) : (
        '12 месяцев / Данные недоступны'
      )}
    </span>
  );
}
function CalendarPanel() {
  return (
    <div className="activity-calendar-panel">
      <div className="activity-kicker">
        <span className="mono">Календарь контрибуций</span>
        <Period />
      </div>
      <ActivityCalendar days={activity.days} />
    </div>
  );
}
function EditorialStatisticsLayout() {
  return (
    <div className="activity-editorial">
      <div className="activity-editorial-detail">
        <div className="activity-art-slot" aria-hidden="true">
          <ActivityWave />
        </div>
        <ActivityMetrics metrics={calendarMetrics} />
      </div>
      <div className="activity-editorial-detail">
        <CalendarPanel />
        <ActivityMetrics metrics={profileMetrics} />
      </div>
    </div>
  );
}
export function Activity() {
  const sectionRef = useRef<HTMLElement>(null);
  useActivityCountUp(sectionRef);
  return (
    <section
      id="activity"
      ref={sectionRef}
      className="activity-section section-start"
      data-timeline-label={activityLabel}
      data-timeline-icon={getIconUrl('Benchmark')}
      aria-labelledby="activity-title"
    >
      <Heading />
      <div className="activity-layout">
        {activity.unavailableReason && (
          <p className="activity-empty">
            Некоторые данные пока недоступны. Показаны только подтверждённые публичные показатели.
          </p>
        )}
        <EditorialStatisticsLayout />
      </div>
    </section>
  );
}
