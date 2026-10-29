export type Reminder = { id: string; date: Date; title: string; body: string; url: string }
export const enableReminders = async (_reminders: Reminder[]) => false
export const scheduleReminders = async (_reminders: Reminder[]) => {}
export const disableReminders = async () => {}
export const onReminderOpened = (_open: (url: string) => void) => () => {}
export const dailyReminders = (
  _times: readonly string[],
  _content: { title: string; body: string; url: string },
): Reminder[] => []
export const askNotificationsOnce = async () => false
export const syncReminders = async (_reminders: Reminder[]) => {}
