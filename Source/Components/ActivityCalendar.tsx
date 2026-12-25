import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, PointerEvent } from 'react';
import { observeStepMotion } from './StepMotion.ts';
import { clearHoverBlur, pulseHoverBlur } from './HoverMotion.ts';

import {
  activityDayMs,
  parseActivityDay,
  sortActivityDays,
  formatActivityDate,
  formatActivityNumber,
} from '../Content/Activity.ts';
import type { ActivityDay } from '../Content/Activity.ts';
type ChartProps = { days: readonly ActivityDay[] };
type Week = { days: (ActivityDay | null)[]; start: string };
const weekSize = 7;
const monthNames = [
  'ЯНВ',
  'ФЕВ',
  'МАР',
  'АПР',
  'МАЙ',
  'ИЮН',
  'ИЮЛ',
  'АВГ',
  'СЕН',
  'ОКТ',
  'НОЯ',
  'ДЕК',
] as const;

function splitWeeks(days: readonly ActivityDay[]): Week[] {
  const sorted = sortActivityDays(days);
  const first = sorted[0];
  if (!first) return [];
  const start = parseActivityDay(first);
  const sunday = start - new Date(start).getUTCDay() * activityDayMs;
  const result: Week[] = [];
  for (const day of sorted) {
    const offset = Math.round((parseActivityDay(day) - sunday) / activityDayMs);
    if (!Number.isFinite(offset) || offset < 0 || offset > 378) continue;
    const weekIndex = Math.floor(offset / weekSize);
    const dayIndex = offset % weekSize;
    let week = result[weekIndex];
    if (!week) {
      week = {
        days: Array<ActivityDay | null>(weekSize).fill(null),
        start: day.date,
      };
      result[weekIndex] = week;
    }
    week.days[dayIndex] = day;
  }
  return result.filter(Boolean);
}

function intensity(count: number, peak: number) {
  return count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(4 * Math.sqrt(count / peak))));
}

function calendarMonths(weeks: readonly Week[]) {
  const months = weeks.flatMap((week, index) => {
    const date =
      week.days.find((day) => day?.date.endsWith('-01'))?.date ??
      (index === 0 ? week.start : undefined);
    return date
      ? [
          {
            key: date.slice(0, 7),
            index,
            label: monthNames[new Date(date + 'T00:00:00Z').getUTCMonth()],
          },
        ]
      : [];
  });
  return months
    .map((month, index) => ({ ...month, end: months[index + 1]?.index ?? weeks.length }))
    .filter((month) => month.end - month.index >= 2)
    .map((month) => ({
      ...month,
      style: { gridColumn: (month.index + 1).toString() + ' / ' + (month.end + 1).toString() },
    }));
}
function useChartSelection(defaultIndex: number, stride: number) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [tabStop, setTabStop] = useState(defaultIndex);
  const selected = hovered ?? focused ?? defaultIndex;
  function focus(event: FocusEvent) {
    const index = Number(event.currentTarget.getAttribute('data-activity-index'));
    setFocused(index);
    setTabStop(index);
  }
  function hover(event: PointerEvent) {
    setHovered(Number(event.currentTarget.getAttribute('data-activity-index')));
  }
  function leave() {
    setHovered(null);
  }
  function blur() {
    setFocused(null);
  }
  function navigate(event: KeyboardEvent) {
    const root = event.currentTarget.closest('.activity-interactive-grid');
    if (!root) return;
    const cells = [...root.querySelectorAll<HTMLElement>('[data-activity-index]')];
    const current = Number(event.currentTarget.getAttribute('data-activity-index'));
    let target: number;
    switch (event.key) {
      case 'ArrowLeft':
        target = current - stride;
        break;
      case 'ArrowRight':
        target = current + stride;
        break;
      case 'ArrowUp':
        target = current - 1;
        break;
      case 'ArrowDown':
        target = current + 1;
        break;
      case 'Home':
        target = Number(cells[0]?.getAttribute('data-activity-index'));
        break;
      case 'End':
        target = Number(cells.at(-1)?.getAttribute('data-activity-index'));
        break;
      default:
        return;
    }
    event.preventDefault();
    cells.find((cell) => Number(cell.getAttribute('data-activity-index')) === target)?.focus();
  }
  return { selected, tabStop, focus, hover, leave, blur, navigate };
}

function EmptyChart() {
  return <div className="activity-chart-empty mono">Нет доступных данных GitHub</div>;
}

function CalendarMonths({ weeks }: { weeks: readonly Week[] }) {
  const months = calendarMonths(weeks);
  const currentMonth = weeks
    .at(-1)
    ?.days.filter((day) => day !== null)
    .at(-1)
    ?.date.slice(0, 7);
  return (
    <div className="activity-chart-months mono" aria-hidden="true">
      {months.map((month) => (
        <span
          key={month.key}
          data-current={month.key === currentMonth || undefined}
          style={month.style}
        >
          <span className="activity-month-name">{month.label}</span>
          <span className="activity-month-number">{month.key.slice(5)}</span>
        </span>
      ))}
    </div>
  );
}
function Legend() {
  return (
    <div className="activity-chart-legend mono" aria-hidden="true">
      <span>МЕНЬШЕ</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span key={level} className="activity-chart-swatch" data-level={level} />
      ))}
      <span>БОЛЬШЕ</span>
    </div>
  );
}

function dayLabel(day: ActivityDay) {
  return `${formatActivityDate(day.date)} / ${formatActivityNumber(day.count)} контрибуций`;
}

export function ActivityCalendar({ days }: ChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const extent = () => scroll.scrollWidth - scroll.clientWidth;
    let previousEnd = extent();
    scroll.scrollLeft = previousEnd;
    const resize = new ResizeObserver(() => {
      const end = extent();
      // Follow the latest date on resize only if the reader was already at the end.
      if (scroll.scrollLeft >= Math.min(previousEnd, end) - 1) scroll.scrollLeft = end;
      previousEnd = end;
    });
    resize.observe(scroll);
    if (scroll.firstElementChild) resize.observe(scroll.firstElementChild);
    return () => {
      resize.disconnect();
    };
  }, [days]);
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const shimmer = chart.querySelectorAll('.activity-calendar-cell[data-level="4"] > span');
    const sync = (running: boolean) => {
      for (const cell of shimmer) cell.toggleAttribute('data-calendar-motion', running);
    };
    const stop = observeStepMotion(chart, (_visible, running) => {
      sync(running);
    });
    return () => {
      stop();
      sync(false);
    };
  }, [days]);
  const weeks = splitWeeks(days);
  const cells = weeks.flatMap((week) => week.days);
  const last = cells.map((day) => day !== null).lastIndexOf(true);
  const { selected, tabStop, focus, hover, leave, blur, navigate } = useChartSelection(
    last,
    weekSize,
  );
  const current = cells[selected] ?? cells[last];
  const noteRef = useRef<HTMLDivElement>(null);
  const previous = useRef(selected);
  useEffect(() => {
    const note = noteRef.current;
    if (!note || previous.current === selected) return;
    previous.current = selected;
    pulseHoverBlur(note);
  }, [selected]);
  useEffect(() => {
    const note = noteRef.current;
    return () => {
      if (note) clearHoverBlur(note);
    };
  }, []);
  const peak = Math.max(1, ...days.map((day) => day.count));
  if (!weeks.length) return <EmptyChart />;
  return (
    <div className="activity-chart" ref={chartRef}>
      <div className="activity-chart-scroll" ref={scrollRef}>
        <div className="activity-calendar-track">
          <CalendarMonths weeks={weeks} />
          <div
            className="activity-calendar-grid activity-interactive-grid"
            aria-label="Контрибуции: ежедневно"
          >
            {cells.map((day, index) =>
              day ? (
                <button
                  type="button"
                  className="activity-calendar-cell"
                  key={day.date}
                  data-level={intensity(day.count, peak)}
                  data-activity-index={index}
                  aria-label={dayLabel(day)}
                  title={dayLabel(day)}
                  data-selected={selected === index || undefined}
                  tabIndex={tabStop === index ? 0 : -1}
                  onFocus={focus}
                  onBlur={blur}
                  onPointerEnter={hover}
                  onPointerLeave={leave}
                  onKeyDown={navigate}
                >
                  <span />
                </button>
              ) : (
                <span key={`empty-${index.toString()}`} />
              ),
            )}
          </div>
        </div>
      </div>
      <div className="activity-chart-note mono" ref={noteRef}>
        <output data-hover-blur>{current ? dayLabel(current) : 'Нет данных'}</output>
        <Legend />
      </div>
    </div>
  );
}
