import { BRAND } from '@/brand'
import { AWAY_GRACE_MS, durationMs, nextMode, sessionsOn, useFocusStore } from '@/features/focus'
import { i18n } from '@/lib/i18n'
import { dailyReminders, type Reminder } from '@/lib/reminders'
import { localDateKey } from '@/lib/utils'

import { useAppStore } from './store'

/** Lets the user know a running timer ran out, including the break that starts on its own after it */
export function timerReminders(now = new Date()): Reminder[] {
  const { timer, settings, awayAt } = useFocusStore.getState()
  if (timer.status !== 'running' || timer.endAt == null || timer.endAt <= now.getTime()) return []
  const ends = (mode: typeof timer.mode, at: number): Reminder => ({
    id: `timer-${mode}-${at}`,
    date: new Date(at),
    title: i18n.t(`notify.${mode}Title`),
    body: i18n.t(`notify.${mode}Body`, {
      minutes:
        mode === 'focus'
          ? settings[nextMode('focus', timer.cycle + 1, settings.longEvery)]
          : settings.focus,
    }),
    url: '/',
  })
  const reminders = [ends(timer.mode, timer.endAt)]
  // Left mid-focus: a nudge while there is still time to save the star
  const warnAt = awayAt == null ? 0 : awayAt + AWAY_GRACE_MS / 2
  if (
    timer.mode === 'focus' &&
    settings.keepStar &&
    warnAt > now.getTime() &&
    warnAt < timer.endAt
  ) {
    reminders.unshift({
      id: `timer-away-${awayAt}`,
      date: new Date(warnAt),
      title: i18n.t('notify.awayTitle'),
      body: i18n.t('notify.awayBody'),
      url: '/',
    })
  }
  if (timer.mode === 'focus' && settings.autoBreak) {
    const breakMode = nextMode('focus', timer.cycle + 1, settings.longEvery)
    reminders.push(ends(breakMode, timer.endAt + durationMs(breakMode, settings)))
  }
  return reminders
}

/** The daily nudge for the next week; today's is dropped once the user has focused today */
export function dailyNudges(now = new Date()): Reminder[] {
  const { settings, sessions } = useFocusStore.getState()
  const focusedToday = sessionsOn(sessions, localDateKey(now)).length > 0
  return dailyReminders(
    [settings.remindAt],
    {
      title: i18n.t('reminders.title', { app: BRAND.name }),
      body: i18n.t('reminders.body', { app: BRAND.name }),
      url: '/',
    },
    now,
  ).filter((reminder) => !focusedToday || localDateKey(reminder.date) !== localDateKey(now))
}

/** Every notification the app should have scheduled right now */
export const appReminders = (
  now = new Date(),
  daily = useAppStore.getState().remindersEnabled,
): Reminder[] => [...timerReminders(now), ...(daily ? dailyNudges(now) : [])]
