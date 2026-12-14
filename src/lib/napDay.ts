import type { SleepSessionData } from './types';

export const NAP_SESSION_MAX_MINUTES = 120;
/** After 7 AM, pre-noon sleep longer than this is still main sleep. */
export const MORNING_NAP_MAX_MINUTES = 3 * 60;
/** 6:00–7:00 AM: fell asleep at dawn, so a 2h+ block is still last night. */
export const DAWN_BEDTIME_END_MINUTES = 7 * 60;
export const SPLIT_GAP_THRESHOLD_MINUTES = 90;
export const MAIN_SLEEP_MIN_MINUTES = 240;
export const NIGHTTIME_BEDTIME_END_MINUTES = 6 * 60;
export const NIGHTTIME_BEDTIME_START_MINUTES = 21 * 60;

/** Main sleep ends before this; daytime naps start here (noon). */
export const MORNING_WAKE_END_MINUTES = 12 * 60;
export const DAYTIME_WAKE_START_MINUTES = MORNING_WAKE_END_MINUTES;
export const DAYTIME_WAKE_END_MINUTES = 21 * 60;

export function parseClockToMinutes(label: string | null | undefined): number | null {
  if (!label || label === '—') return null;
  const normalized = label.trim().replace(/\u202f/g, ' ');
  const match = normalized.match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const ampm = match[3].toUpperCase();
  if (Number.isNaN(hour) || Number.isNaN(minute) || minute > 59) return null;

  if (hour === 12) hour = 0;
  if (ampm === 'PM') hour += 12;
  return hour * 60 + minute;
}

export function inferSplitGapMinutes(
  bedtime: string,
  wakeTime: string,
  inBedMinutes: number,
): number | null {
  const start = parseClockToMinutes(bedtime);
  const end = parseClockToMinutes(wakeTime);
  if (start === null || end === null || inBedMinutes <= 0) return null;

  let span = end - start;
  if (span < 0) span += 1440;

  const gap = span - inBedMinutes;
  return gap > 0 ? gap : 0;
}

export function hasMultipleSessions(input: {
  sessionBreakdown?: SleepSessionData[];
}): boolean {
  return (input.sessionBreakdown?.length ?? 0) > 1;
}

export function hasCompletedSplitSleep(input: {
  sessionBreakdown?: SleepSessionData[];
}): boolean {
  const sessions = input.sessionBreakdown ?? [];
  if (sessions.length < 2) return false;
  return classifySessionNaps(sessions).some((isNap) => !isNap);
}

export function hasNapDay(input: {
  bedtime: string;
  wakeTime: string;
  inBedMinutes: number;
  sessionBreakdown?: SleepSessionData[];
}): boolean {
  if (input.sessionBreakdown && input.sessionBreakdown.length > 0) {
    return countNaps(input.sessionBreakdown) > 0;
  }
  const gap = inferSplitGapMinutes(input.bedtime, input.wakeTime, input.inBedMinutes);
  return gap !== null && gap >= SPLIT_GAP_THRESHOLD_MINUTES;
}

export function isDaytimeWake(wakeTime: string): boolean {
  const mins = parseClockToMinutes(wakeTime);
  if (mins === null) return false;
  return mins >= DAYTIME_WAKE_START_MINUTES && mins <= DAYTIME_WAKE_END_MINUTES;
}

function isNighttimeBedtime(bedtime: string): boolean {
  const mins = parseClockToMinutes(bedtime);
  if (mins === null) return false;
  return mins >= NIGHTTIME_BEDTIME_START_MINUTES || mins < NIGHTTIME_BEDTIME_END_MINUTES;
}

function isLateMorningBedtime(bedtime: string): boolean {
  const mins = parseClockToMinutes(bedtime);
  if (mins === null) return false;
  return mins >= NIGHTTIME_BEDTIME_END_MINUTES && mins < MORNING_WAKE_END_MINUTES;
}

function isDawnBedtime(bedtime: string): boolean {
  const mins = parseClockToMinutes(bedtime);
  if (mins === null) return false;
  return mins >= NIGHTTIME_BEDTIME_END_MINUTES && mins < DAWN_BEDTIME_END_MINUTES;
}

function isMorningWake(wakeTime: string): boolean {
  const mins = parseClockToMinutes(wakeTime);
  if (mins === null) return false;
  return mins < MORNING_WAKE_END_MINUTES;
}

export function matchesMainSleepPattern(session: SleepSessionData): boolean {
  if (isNighttimeBedtime(session.bedtime) && isMorningWake(session.wakeTime)) {
    return true;
  }
  if (session.asleepMinutes >= MAIN_SLEEP_MIN_MINUTES && isMorningWake(session.wakeTime)) {
    return true;
  }
  // 6:16–9:41 AM is last night. After 7 AM, only a 3h+ block still is.
  if (
    isLateMorningBedtime(session.bedtime)
    && isMorningWake(session.wakeTime)
    && session.asleepMinutes > NAP_SESSION_MAX_MINUTES
    && (isDawnBedtime(session.bedtime) || session.asleepMinutes > MORNING_NAP_MAX_MINUTES)
  ) {
    return true;
  }
  return false;
}

function classifyStandaloneIsNap(session: SleepSessionData): boolean {
  if (session.asleepMinutes >= MAIN_SLEEP_MIN_MINUTES) return false;
  if (matchesMainSleepPattern(session)) return false;
  if (isDaytimeWake(session.wakeTime)) return true;
  if (isLateMorningBedtime(session.bedtime) && isMorningWake(session.wakeTime)) return true;
  return session.asleepMinutes <= NAP_SESSION_MAX_MINUTES;
}

export function classifySessionNaps(sessions: SleepSessionData[]): boolean[] {
  return sessions.map((session) => classifyStandaloneIsNap(session));
}

export function isOvernightSession(session: SleepSessionData): boolean {
  return matchesMainSleepPattern(session);
}

export function isNapSession(
  session: SleepSessionData,
  sessionIndex?: number,
  allSessions?: SleepSessionData[],
): boolean {
  if (allSessions && allSessions.length > 1 && sessionIndex !== undefined) {
    return classifySessionNaps(allSessions)[sessionIndex];
  }
  return classifyStandaloneIsNap(session);
}

export function countNaps(sessions?: SleepSessionData[]): number {
  if (!sessions?.length) return 0;
  return classifySessionNaps(sessions).filter(Boolean).length;
}

export function getSessionLabel(
  _session: SleepSessionData,
  index: number,
  sessions: SleepSessionData[],
): string {
  const napFlags = classifySessionNaps(sessions);
  if (napFlags[index]) {
    if (sessions.length === 1) return 'Nap';
    const napIndex = napFlags.slice(0, index + 1).filter(Boolean).length;
    const totalNaps = napFlags.filter(Boolean).length;
    return totalNaps === 1 ? 'Nap' : `Nap ${napIndex}`;
  }
  if (sessions.length === 1) return 'Sleep';
  const overnightIndex = napFlags.slice(0, index + 1).filter((isNap) => !isNap).length;
  const totalOvernight = napFlags.filter((isNap) => !isNap).length;
  return totalOvernight === 1 ? 'Overnight' : `Overnight ${overnightIndex}`;
}

export type LabeledSession = {
  label: string;
  bedtime: string;
  wakeTime: string;
  asleepMinutes: number;
  isNap: boolean;
};

export function getLabeledSessions(sessions?: SleepSessionData[]): LabeledSession[] {
  if (!sessions?.length) return [];
  const napFlags = classifySessionNaps(sessions);
  return sessions.map((session, index) => ({
    label: getSessionLabel(session, index, sessions),
    bedtime: session.bedtime,
    wakeTime: session.wakeTime,
    asleepMinutes: session.asleepMinutes,
    isNap: napFlags[index],
  }));
}
