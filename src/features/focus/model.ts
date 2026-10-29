import { localDateKey } from '@/lib/utils'

export type Mode = 'focus' | 'short' | 'long'
export const MODES: readonly Mode[] = ['focus', 'short', 'long']

/** Soft night colours a subject can wear */
export const SUBJECT_COLORS = ['pink', 'yellow', 'blue', 'mint', 'lilac', 'orange'] as const
export type SubjectColor = (typeof SUBJECT_COLORS)[number]

/** Static class names, so Tailwind sees every one */
export const BG: Record<SubjectColor, string> = {
  pink: 'bg-pink',
  yellow: 'bg-yellow',
  blue: 'bg-blue',
  mint: 'bg-mint',
  lilac: 'bg-lilac',
  orange: 'bg-orange',
}

/** Each timer mode has its own block colour */
export const MODE_COLOR: Record<Mode, SubjectColor> = { focus: 'pink', short: 'mint', long: 'blue' }

export type Subject = { id: string; name: string; color: SubjectColor }

/** Something to get done, estimated in focus sessions */
export type Task = {
  id: string
  title: string
  /** Sessions the user expects it to take */
  estimate: number
  /** Focus sessions spent on it so far */
  done: number
  completed: boolean
  subjectId: string | null
  createdAt: number
}

export const TASK_ESTIMATE = { min: 1, max: 12 } as const

/** Background sounds that play while focusing */
export const AMBIENTS = ['off', 'rain', 'cafe', 'fire', 'ocean', 'white', 'brown'] as const
export type Ambient = (typeof AMBIENTS)[number]

/** A finished focus session */
export type Session = {
  id: string
  /** Epoch ms when it ended */
  endedAt: number
  minutes: number
  subjectId: string | null
  /** The task it went to, if any */
  taskId?: string | null
}

export type TimerSettings = {
  focus: number
  short: number
  long: number
  /** Focus sessions before a long break */
  longEvery: number
  /** Focus sessions a day */
  dailyGoal: number
  autoBreak: boolean
  autoFocus: boolean
  keepAwake: boolean
  /** Daily nudge time, "HH:MM" */
  remindAt: string
  ambient: Ambient
  /** Leaving the app mid-focus puts the star out */
  keepStar: boolean
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focus: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  dailyGoal: 8,
  autoBreak: true,
  autoFocus: false,
  keepAwake: true,
  remindAt: '19:00',
  ambient: 'off',
  keepStar: true,
}

/** How long the app may be left during a focus run before its star goes out */
export const AWAY_GRACE_MS = 10_000

/** A focus run lost by leaving the app; it shows as a dark star for that day */
export type DimmedRun = { id: string; at: number; minutes: number }

/** Allowed ranges and steps for the settings steppers */
export const LIMITS = {
  focus: { min: 5, max: 90, step: 5 },
  short: { min: 1, max: 30, step: 1 },
  long: { min: 5, max: 45, step: 5 },
  longEvery: { min: 2, max: 8, step: 1 },
  dailyGoal: { min: 1, max: 16, step: 1 },
} as const

export const clampSetting = (key: keyof typeof LIMITS, value: number) =>
  Math.min(LIMITS[key].max, Math.max(LIMITS[key].min, Math.round(value)))

export const durationMs = (mode: Mode, settings: TimerSettings) => settings[mode] * 60_000

/** What comes after a finished `mode`; `cycle` counts focus sessions finished so far, this one included */
export function nextMode(mode: Mode, cycle: number, longEvery: number): Mode {
  if (mode !== 'focus') return 'focus'
  return cycle > 0 && cycle % longEvery === 0 ? 'long' : 'short'
}

/** "MM:SS", or "H:MM:SS" past an hour; rounds up so the last second still reads 00:01 */
export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}

/** "1h 20m" style total, using the given unit labels */
export function formatMinutes(minutes: number, units: { h: string; m: string }) {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  if (hours === 0) return `${rest}${units.m}`
  return rest === 0 ? `${hours}${units.h}` : `${hours}${units.h} ${rest}${units.m}`
}

export const sessionDay = (session: Session) => localDateKey(new Date(session.endedAt))

export const sessionsOn = (sessions: readonly Session[], day: string) =>
  sessions.filter((session) => sessionDay(session) === day)

export const totalMinutes = (sessions: readonly Session[]) =>
  sessions.reduce((sum, session) => sum + session.minutes, 0)

/** The last `days` days ending today, oldest first, with focus minutes on each */
export function minutesByDay(sessions: readonly Session[], days: number, now = new Date()) {
  const result: { day: string; date: Date; minutes: number }[] = []
  for (let back = days - 1; back >= 0; back--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
    const day = localDateKey(date)
    result.push({ day, date, minutes: totalMinutes(sessionsOn(sessions, day)) })
  }
  return result
}

/**
 * Days in a row with at least one focus session, counting back from today. A day not yet
 * started does not break the streak: before the first session today, it counts from yesterday.
 */
export function streak(sessions: readonly Session[], now = new Date()) {
  const days = new Set(sessions.map(sessionDay))
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!days.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let count = 0
  while (days.has(localDateKey(cursor))) {
    count++
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

/** Longest run of consecutive focus days ever */
export function bestStreak(sessions: readonly Session[]) {
  const days = [...new Set(sessions.map(sessionDay))].sort()
  let best = 0
  let run = 0
  let previous: Date | null = null
  for (const day of days) {
    const [y = 0, m = 1, d = 1] = day.split('-').map(Number)
    const date = new Date(y, m - 1, d)
    const gap = previous ? Math.round((date.getTime() - previous.getTime()) / 86_400_000) : 0
    run = gap === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = date
  }
  return best
}

/** Focus minutes per subject (null = no subject), biggest first */
export function minutesBySubject(sessions: readonly Session[]) {
  const totals = new Map<string | null, number>()
  for (const session of sessions) {
    totals.set(session.subjectId, (totals.get(session.subjectId) ?? 0) + session.minutes)
  }
  return [...totals.entries()]
    .map(([subjectId, minutes]) => ({ subjectId, minutes }))
    .sort((a, b) => b.minutes - a.minutes)
}
