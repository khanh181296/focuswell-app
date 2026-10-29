import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

import { kvStorage } from '../storage'

export type Reminder = { id: string; date: Date; title: string; body: string; url: string }

// With the app open, the timer screen rings and celebrates on its own; other reminders still show
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const timer = notification.request.identifier.startsWith('timer-')
    return {
      shouldShowBanner: !timer,
      shouldShowList: !timer,
      shouldPlaySound: !timer,
      shouldSetBadge: false,
    }
  },
})

/** Timers have to be heard: a high-importance channel with the phone's own sound and a buzz */
const CHANNEL = 'focus-alerts'
let channelReady: Promise<unknown> | null = null
const ensureChannel = () => {
  if (Platform.OS !== 'android') return Promise.resolve()
  channelReady ??= Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Focus timer',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
  }).catch(() => undefined)
  return channelReady
}

const ASKED_KEY = 'notifications-asked'

/** Asks for notification permission the first time only; later calls just report the answer */
export async function askNotificationsOnce() {
  if (Platform.OS === 'web') return false
  const { status } = await Notifications.getPermissionsAsync()
  if (status === 'granted') return true
  if (kvStorage.getString(ASKED_KEY)) return false
  kvStorage.setString(ASKED_KEY, new Date().toISOString())
  return (await Notifications.requestPermissionsAsync()).status === 'granted'
}

let queue: Promise<unknown> = Promise.resolve()

/** Schedules `reminders` if notifications are allowed, without asking; calls run one at a time */
export function syncReminders(reminders: Reminder[]) {
  if (Platform.OS === 'web') return Promise.resolve()
  queue = queue
    .then(async () => {
      const { status } = await Notifications.getPermissionsAsync()
      if (status !== 'granted') return
      if (reminders.length === 0) await disableReminders()
      else await scheduleReminders(reminders)
    })
    .catch(() => undefined)
  return queue
}

/** Ask for permission (once) and schedule the given reminders. */
export async function enableReminders(reminders: Reminder[]) {
  let { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
  if (status !== 'granted') return false
  await scheduleReminders(reminders)
  return true
}

/** Replaces every scheduled reminder with `reminders`, one notification each. */
export async function scheduleReminders(reminders: Reminder[]) {
  await ensureChannel()
  await disableReminders()
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { title: reminder.title, body: reminder.body, data: { url: reminder.url } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.date,
        channelId: CHANNEL,
      },
    })
  }
}

export async function disableReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined)
}

/** Opens the screen a tapped reminder points to, including when it launched the app. */
export function onReminderOpened(open: (url: string) => void) {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const url = response?.notification.request.content.data?.url
    if (typeof url === 'string') open(url)
  }
  void Notifications.getLastNotificationResponseAsync().then(handle)
  const subscription = Notifications.addNotificationResponseReceivedListener(handle)
  return () => subscription.remove()
}

/** Daily reminders at fixed times ("HH:MM") for the next `days` days */
export function dailyReminders(
  times: readonly string[],
  content: { title: string; body: string; url: string },
  now = new Date(),
  days = 7,
): Reminder[] {
  const reminders: Reminder[] = []
  for (let day = 0; day < days; day++) {
    for (const time of times) {
      const [hours = 0, minutes = 0] = time.split(':').map(Number)
      const date = new Date(now)
      date.setDate(now.getDate() + day)
      date.setHours(hours, minutes, 0, 0)
      if (date > now) reminders.push({ id: `${date.toISOString()}`, date, ...content })
    }
  }
  return reminders
}
