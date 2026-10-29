import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AppState } from 'react-native'

import { useFocusStore } from '@/features/focus'
import { syncReminders } from '@/lib/reminders'

import { appReminders } from './reminders'
import { useAppStore } from './store'

/** Keeps the scheduled notifications in step with the timer, today's sessions and the settings */
export function useNotificationSync() {
  const { i18n } = useTranslation()
  const daily = useAppStore((state) => state.remindersEnabled)
  const status = useFocusStore((state) => state.timer.status)
  const endAt = useFocusStore((state) => state.timer.endAt)
  const sessions = useFocusStore((state) => state.sessions.length)
  const settings = useFocusStore((state) => state.settings)

  useEffect(() => {
    void syncReminders(appReminders())
  }, [daily, status, endAt, sessions, settings, i18n.language])

  // A new day brings back today's nudge
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncReminders(appReminders())
    })
    return () => subscription.remove()
  }, [])
}
