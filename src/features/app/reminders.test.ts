import { DEFAULT_SETTINGS, useFocusStore } from '@/features/focus'

import { appReminders, dailyNudges, timerReminders } from './reminders'

// The real date maths; only the notification calls stay mocked
jest.mock('@/lib/reminders', () => ({
  ...jest.requireActual('@/lib/reminders'),
  scheduleReminders: jest.fn(async () => {}),
}))
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }))

const MIN = 60_000
const NOW = new Date(2026, 9, 29, 9, 0)

beforeEach(() => {
  useFocusStore.setState({ settings: { ...DEFAULT_SETTINGS }, sessions: [], subjects: [] })
  useFocusStore.getState().setMode('focus')
})

describe('app reminders', () => {
  it('has no timer alert while idle', () => {
    expect(timerReminders(NOW)).toEqual([])
  })

  it('rings at the end of a focus run and again when the automatic break ends', () => {
    useFocusStore.getState().start(NOW.getTime())
    const reminders = timerReminders(NOW)
    expect(reminders.map((r) => r.date.getTime() - NOW.getTime())).toEqual([25 * MIN, 30 * MIN])
    expect(reminders.every((r) => r.id.startsWith('timer-'))).toBe(true)
  })

  it('rings only once when breaks wait for the user', () => {
    useFocusStore.getState().updateSettings({ autoBreak: false })
    useFocusStore.getState().start(NOW.getTime())
    expect(timerReminders(NOW)).toHaveLength(1)
  })

  it('drops a paused timer', () => {
    useFocusStore.getState().start(NOW.getTime())
    useFocusStore.getState().pause(NOW.getTime() + MIN)
    expect(timerReminders(NOW)).toEqual([])
  })

  it('nudges daily at the chosen time, skipping today once the user has focused', () => {
    expect(dailyNudges(NOW)).toHaveLength(7)
    expect(dailyNudges(NOW)[0]!.date.getHours()).toBe(19)
    useFocusStore.setState({
      sessions: [{ id: 'a', endedAt: NOW.getTime() - MIN, minutes: 25, subjectId: null }],
    })
    const nudges = dailyNudges(NOW)
    expect(nudges).toHaveLength(6)
    expect(nudges[0]!.date.getDate()).toBe(30)
  })

  it('leaves the daily nudge out when it is switched off', () => {
    expect(appReminders(NOW, false)).toEqual([])
    expect(appReminders(NOW, true)).toHaveLength(7)
  })
})
