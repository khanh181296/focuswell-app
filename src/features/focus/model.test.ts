import {
  bestStreak,
  clampSetting,
  formatClock,
  formatMinutes,
  minutesByDay,
  minutesBySubject,
  nextMode,
  type Session,
  streak,
} from './model'

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()
const session = (endedAt: number, minutes = 25, subjectId: string | null = null): Session => ({
  id: String(endedAt),
  endedAt,
  minutes,
  subjectId,
})

describe('focus model', () => {
  it('formats the clock, rounding the last second up', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00')
    expect(formatClock(400)).toBe('00:01')
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(-5)).toBe('00:00')
    expect(formatClock(90 * 60_000)).toBe('1:30:00')
  })

  it('formats totals', () => {
    const units = { h: 'h', m: 'm' }
    expect(formatMinutes(0, units)).toBe('0m')
    expect(formatMinutes(45, units)).toBe('45m')
    expect(formatMinutes(120, units)).toBe('2h')
    expect(formatMinutes(135, units)).toBe('2h 15m')
  })

  it('picks a long break every few sessions', () => {
    expect(nextMode('focus', 1, 4)).toBe('short')
    expect(nextMode('focus', 3, 4)).toBe('short')
    expect(nextMode('focus', 4, 4)).toBe('long')
    expect(nextMode('focus', 8, 4)).toBe('long')
    expect(nextMode('short', 2, 4)).toBe('focus')
    expect(nextMode('long', 0, 4)).toBe('focus')
  })

  it('keeps settings inside their limits', () => {
    expect(clampSetting('focus', 200)).toBe(90)
    expect(clampSetting('short', 0)).toBe(1)
    expect(clampSetting('dailyGoal', 7.6)).toBe(8)
  })

  it('counts a streak that survives a day not yet started', () => {
    const now = new Date(2026, 9, 29, 8)
    const sessions = [session(at(2026, 10, 27)), session(at(2026, 10, 28))]
    expect(streak(sessions, now)).toBe(2)
    expect(streak([...sessions, session(at(2026, 10, 29, 7))], now)).toBe(3)
    expect(streak([session(at(2026, 10, 26))], now)).toBe(0)
    expect(streak([], now)).toBe(0)
  })

  it('finds the best streak, across month ends', () => {
    const sessions = [
      session(at(2026, 9, 29)),
      session(at(2026, 9, 30)),
      session(at(2026, 10, 1)),
      session(at(2026, 10, 1, 18)),
      session(at(2026, 10, 5)),
    ]
    expect(bestStreak(sessions)).toBe(3)
    expect(bestStreak([])).toBe(0)
  })

  it('totals minutes per day, oldest first, local days', () => {
    const now = new Date(2026, 9, 29, 20)
    const days = minutesByDay(
      [
        session(at(2026, 10, 29, 0), 25),
        session(at(2026, 10, 29, 23), 50),
        session(at(2026, 10, 27), 15),
      ],
      3,
      now,
    )
    expect(days.map((day) => [day.day, day.minutes])).toEqual([
      ['2026-10-27', 15],
      ['2026-10-28', 0],
      ['2026-10-29', 75],
    ])
  })

  it('ranks subjects by time', () => {
    const rows = minutesBySubject([
      session(1, 25, 'maths'),
      session(2, 25, null),
      session(3, 50, 'maths'),
    ])
    expect(rows).toEqual([
      { subjectId: 'maths', minutes: 75 },
      { subjectId: null, minutes: 25 },
    ])
  })
})
