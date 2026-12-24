import snapshot from './ActivitySnapshot.json';

export type ActivityDay = { date: string; count: number };

export type ActivitySnapshot = {
  username: string;
  profileUrl: string;
  checkedAt: string | null;
  period: { from: string; to: string } | null;
  contributions: number | null;
  commits: number | null;
  publicRepositories: number | null;
  latestActivity: string | null;
  days: readonly ActivityDay[];
  repositories: readonly {
    name: string;
    url: string;
    commits: number | null;
    updatedAt: string | null;
  }[];
  source: string;
  unavailableReason: string | null;
};

export const activity: ActivitySnapshot = snapshot;

export const activityDayMs = 86_400_000;
const numberFormatter = new Intl.NumberFormat('ru-RU');
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });
const shortDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatActivityNumber(value: number | null) {
  return value === null ? '-' : numberFormatter.format(value);
}

export function formatActivityDate(value: string | null, short = false) {
  return value ? (short ? shortDateFormatter : dateFormatter).format(new Date(value)) : '-';
}

export function parseActivityDay(day: ActivityDay) {
  return Date.parse(day.date + 'T00:00:00Z');
}

export function sortActivityDays(days: readonly ActivityDay[]) {
  return [...days].sort((a, b) => a.date.localeCompare(b.date));
}

/** Derive calendar-only figures. Missing dates always break a streak. */
export function summarizeActivityDays(days: readonly ActivityDay[]) {
  if (!days.length) return { activeDays: null, longestStreak: null };
  const ordered = sortActivityDays(days);
  let activeDays = 0;
  let longestStreak = 0;
  let streak = 0;
  let previous = -Infinity;
  for (const day of ordered) {
    const time = parseActivityDay(day);
    if (day.count > 0) {
      activeDays += 1;
      streak = time - previous === activityDayMs ? streak + 1 : 1;
      longestStreak = Math.max(longestStreak, streak);
    } else streak = 0;
    previous = time;
  }
  return { activeDays, longestStreak };
}
