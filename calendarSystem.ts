// calendarSystem.ts — 40-day year calendar (4 seasons x 10 days), continuous weekdays, moon phases, and solar curve
import { DAY_DURATION_SECONDS } from './version';

export type SeasonName = 'Spring' | 'Summer' | 'Rainy' | 'Winter';
export type WeekdayName = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const SEASONS: SeasonName[] = ['Spring', 'Summer', 'Rainy', 'Winter'];
export const WEEKDAYS: WeekdayName[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAYS_PER_SEASON = 10;
export const DAYS_PER_YEAR = SEASONS.length * DAYS_PER_SEASON; // 40
export const MOON_CYCLE_DAYS = 10;

export const MOON_PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
  'Waning Crescent',
];

export interface MoonInfo {
  cycleDay: number;       // 0..9
  phase01: number;        // 0..1 (0 = new, 0.5 = full)
  illumination: number;   // 0..1
  name: string;
}

export interface SolarInfo {
  sunriseHour: number;
  sunsetHour: number;
  dayLengthHours: number;
}

export interface CalendarSnapshot {
  totalDayIndex: number;  // 0-based since Day 1
  year: number;           // 1-based
  dayOfYear: number;      // 0..39
  seasonIndex: number;    // 0..3
  season: SeasonName;
  dayOfSeason: number;    // 1..10
  weekdayIndex: number;   // 0=Mon .. 6=Sun
  weekday: WeekdayName;
  isSunday: boolean;
  timeOfDay01: number;    // 0..1
  hour: number;           // 0..24 float
  timeText: string;       // HH:MM
  dateText: string;       // "Mon, 1 Spring, Year 1"
  dateTimeText: string;   // "Mon, 1 Spring, Year 1 · 06:00"
  moon: MoonInfo;
  solar: SolarInfo;
}

export interface SeasonDayEntry {
  totalDayIndex: number;
  dayOfSeason: number;
  weekday: WeekdayName;
  weekdayIndex: number;
  isSunday: boolean;
  isToday: boolean;
  moon: MoonInfo;
}

export function getMoonInfo(totalDayIndex: number): MoonInfo {
  const safe = Math.max(0, Math.floor(totalDayIndex));
  const cycleDay = safe % MOON_CYCLE_DAYS;
  const phase01 = cycleDay / MOON_CYCLE_DAYS;
  // 0 at New Moon (day 0), 1 at Full Moon (day 5)
  const illumination = 0.5 - 0.5 * Math.cos(phase01 * Math.PI * 2);
  return {
    cycleDay,
    phase01,
    illumination,
    name: MOON_PHASE_NAMES[cycleDay] ?? 'New Moon',
  };
}

/** Smooth sunrise/sunset/day length curve peaking in mid-Summer (day 15) and shortest in mid-Winter (day 35). */
export function getSolarInfo(dayOfYear: number): SolarInfo {
  const d = ((dayOfYear % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  // sin = +1 at d=15 (mid Summer), -1 at d=35 (mid Winter)
  const seasonalWave = Math.sin(((d - 5) / DAYS_PER_YEAR) * Math.PI * 2);
  const dayLengthHours = 12.2 + 2.0 * seasonalWave; // 10.2h winter .. 14.2h summer
  const sunriseHour = 12.0 - dayLengthHours * 0.5;
  const sunsetHour = 12.0 + dayLengthHours * 0.5;
  return { sunriseHour, sunsetHour, dayLengthHours };
}

export function formatHourHHMM(hour: number): string {
  const hNorm = ((hour % 24) + 24) % 24;
  const totalMins = Math.floor(hNorm * 60 + 1e-4) % 1440;
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getCalendarSnapshot(timeSeconds: number): CalendarSnapshot {
  const safeSec = Math.max(0, timeSeconds);
  const totalDayIndex = Math.floor(safeSec / DAY_DURATION_SECONDS);
  const timeOfDay01 = ((safeSec / DAY_DURATION_SECONDS) % 1 + 1) % 1;
  const hour = timeOfDay01 * 24;
  const year = Math.floor(totalDayIndex / DAYS_PER_YEAR) + 1;
  const dayOfYear = totalDayIndex % DAYS_PER_YEAR;
  const seasonIndex = Math.floor(dayOfYear / DAYS_PER_SEASON);
  const season = SEASONS[seasonIndex];
  const dayOfSeason = (dayOfYear % DAYS_PER_SEASON) + 1;
  const weekdayIndex = totalDayIndex % 7;
  const weekday = WEEKDAYS[weekdayIndex];
  const timeText = formatHourHHMM(hour);
  const dateText = `${weekday}, ${dayOfSeason} ${season}, Year ${year}`;
  return {
    totalDayIndex,
    year,
    dayOfYear,
    seasonIndex,
    season,
    dayOfSeason,
    weekdayIndex,
    weekday,
    isSunday: weekdayIndex === 6,
    timeOfDay01,
    hour,
    timeText,
    dateText,
    dateTimeText: `${dateText} · ${timeText}`,
    moon: getMoonInfo(totalDayIndex),
    solar: getSolarInfo(dayOfYear),
  };
}

export function getSeasonCalendarDays(snapshot: CalendarSnapshot): SeasonDayEntry[] {
  const seasonStartDay = (snapshot.year - 1) * DAYS_PER_YEAR + snapshot.seasonIndex * DAYS_PER_SEASON;
  const days: SeasonDayEntry[] = [];
  for (let i = 0; i < DAYS_PER_SEASON; i++) {
    const totalDayIndex = seasonStartDay + i;
    const weekdayIndex = totalDayIndex % 7;
    days.push({
      totalDayIndex,
      dayOfSeason: i + 1,
      weekday: WEEKDAYS[weekdayIndex],
      weekdayIndex,
      isSunday: weekdayIndex === 6,
      isToday: totalDayIndex === snapshot.totalDayIndex,
      moon: getMoonInfo(totalDayIndex),
    });
  }
  return days;
}
