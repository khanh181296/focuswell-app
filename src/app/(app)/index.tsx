import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react-native'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, Pressable, ScrollView, View } from 'react-native'

import { dialog, toast } from '@/components/feedback'
import { NightHeader } from '@/components/night/drawer'
import { NightSky } from '@/components/night/night-sky'
import { Icon, type SheetRef, Text } from '@/components/ui'
import {
  AMBIENT_ICON,
  AmbientSheet,
  type Finished,
  formatMinutes,
  type Mode,
  MODES,
  RING_COLOR,
  sessionsOn,
  StarRow,
  streak,
  SubjectSheet,
  TaskDeck,
  TimerRing,
  totalMinutes,
  unlockedAt,
  useAmbient,
  useFocusStore,
  useTimer,
} from '@/features/focus'
import { maybeShowInterstitial, prepareInterstitial } from '@/lib/ads'
import { askNotificationsOnce } from '@/lib/reminders'
import { maybeAskForReview } from '@/lib/review'
import { playEffect } from '@/lib/sound'
import { cn, localDateKey, useToday } from '@/lib/utils'

/** Break tips in the translations, shown in turn */
const BREAK_TIPS = ['0', '1', '2', '3', '4', '5'] as const

/** A run counts as started once it has gone this long; leaving it then asks first */
const STARTED_MS = 60_000

const MODE_DOT: Record<Mode, string> = { focus: 'bg-star', short: 'bg-mint', long: 'bg-blue' }

function periodOfDay(hour: number) {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

export default function FocusScreen() {
  const { t } = useTranslation()
  const today = useToday()
  const sheet = useRef<SheetRef>(null)
  const ambientSheet = useRef<SheetRef>(null)
  const [stamp, setStamp] = useState(0)
  const [previewing, setPreviewing] = useState(false)
  const settings = useFocusStore((state) => state.settings)
  const sessions = useFocusStore((state) => state.sessions)
  const subjects = useFocusStore((state) => state.subjects)
  const subjectId = useFocusStore((state) => state.subjectId)
  const tasks = useFocusStore((state) => state.tasks)
  const activeTaskId = useFocusStore((state) => state.activeTaskId)
  const subject = subjects.find((item) => item.id === subjectId)
  const openTasks = tasks.filter((task) => !task.completed)
  const activeTask = openTasks.find((task) => task.id === activeTaskId)

  const onFinish = useCallback(
    (finished: Finished[], live: boolean) => {
      const focusDone = finished.filter((item) => item.session).length
      const last = finished[finished.length - 1]!
      if (!live) {
        if (focusDone > 0) toast.success(t('focus.doneAway', { count: focusDone }))
        return
      }
      setStamp((value) => value + 1)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      playEffect(last.mode === 'focus' ? 'win' : 'timer')
      const bright = finished.find((item) => item.brightDay)
      const unlocked = bright ? unlockedAt(useFocusStore.getState().brightDays.length) : null
      const taskDone = finished.find((item) => item.taskDone)
      if (unlocked) {
        playEffect('badge')
        toast.success(t('sky.unlocked', { name: t(`sky.names.${unlocked.id}`) }), 5000)
      }
      if (taskDone) toast.info(t('tasks.estimateReached'))
      if (last.mode === 'focus') {
        toast.success(t(`focus.next.${last.next}`))
        void maybeAskForReview(useFocusStore.getState().sessions.length)
        // The break is a natural pause; the ad only shows if it is already loaded
        setTimeout(maybeShowInterstitial, 1800)
      } else {
        toast.info(t('focus.backToFocus'))
      }
    },
    [t],
  )

  const onDimmed = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    playEffect('whoosh')
    toast.error(t('focus.starOut'), 5000)
  }, [t])

  const { timer, left } = useTimer(onFinish, onDimmed)
  const elapsed = timer.planned - left
  const started = timer.status !== 'idle' && elapsed >= STARTED_MS && timer.mode === 'focus'
  const running = timer.status === 'running'
  useAmbient(settings.ambient, (running && timer.mode === 'focus') || previewing)

  const todays = sessionsOn(sessions, today)
  const dimmed = useFocusStore((state) => state.dimmed)
  const darkToday = dimmed.filter((run) => localDateKey(new Date(run.at)) === today).length
  const days = streak(sessions)
  const header = t('focus.header', {
    period: t(`focus.period.${periodOfDay(new Date().getHours())}`),
    time: formatMinutes(totalMinutes(todays), { h: t('units.h'), m: t('units.m') }),
  })

  const start = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    playEffect('tap')
    useFocusStore.getState().start()
    if (timer.mode === 'focus') void prepareInterstitial()
    // Ask the first time a timer runs, when the reason is obvious
    if (Platform.OS !== 'web' && !(await askNotificationsOnce())) {
      toast.info(t('focus.notifyOff'))
    }
  }

  const pause = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    useFocusStore.getState().pause()
  }

  const confirmDrop = async () =>
    !started ||
    (await dialog.confirm({
      title: t('focus.dropTitle'),
      message: t('focus.dropBody'),
      confirmLabel: t('focus.drop'),
      destructive: true,
    }))

  const reset = async () => {
    if (!(await confirmDrop())) return
    playEffect('whoosh')
    useFocusStore.getState().reset()
  }

  const skip = async () => {
    if (!(await confirmDrop())) return
    playEffect('whoosh')
    useFocusStore.getState().skip()
  }

  const changeMode = async (mode: Mode) => {
    if (mode === timer.mode) return
    if (!(await confirmDrop())) return
    void Haptics.selectionAsync()
    useFocusStore.getState().setMode(mode)
  }

  const caption =
    timer.status === 'paused'
      ? t('focus.paused')
      : timer.mode === 'focus' && activeTask
        ? activeTask.title
        : timer.mode === 'focus' && subject
          ? subject.name
          : t(`focus.label.${timer.mode}`)

  const untilLong = settings.longEvery - (timer.cycle % settings.longEvery)

  return (
    <View className="flex-1 bg-background">
      <NightSky />
      <NightHeader
        title={header}
        right={
          days > 0 ? (
            <Text variant="label" className="text-star">
              ✦ {days}
            </Text>
          ) : null
        }
      />
      <ScrollView contentContainerClassName="gap-5 px-5 pb-10 pt-2">
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap justify-center gap-1">
          {MODES.map((mode) => {
            const selected = mode === timer.mode
            return (
              <Pressable
                key={mode}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => void changeMode(mode)}
                className={cn(
                  'h-9 flex-row items-center gap-2 rounded-full px-3',
                  selected ? 'bg-card' : 'active:bg-card/50',
                )}
              >
                <View
                  className={cn('size-2 rounded-full', MODE_DOT[mode], !selected && 'opacity-40')}
                />
                <Text
                  variant="label"
                  className={selected ? 'text-foreground' : 'text-muted-foreground'}
                >
                  {t(`focus.mode.${mode}`)}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <TimerRing
          mode={timer.mode}
          left={left}
          planned={timer.planned}
          caption={caption}
          stamp={stamp}
        />

        <View className="-mt-2 items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ambient.title')}
            accessibilityValue={{ text: t(`ambient.${settings.ambient}`) }}
            onPress={() => ambientSheet.current?.present()}
            className="h-9 flex-row items-center gap-2 rounded-full bg-card/70 px-4 active:opacity-80"
          >
            <Icon
              as={AMBIENT_ICON[settings.ambient]}
              size={16}
              color={settings.ambient === 'off' ? 'muted-foreground' : 'star'}
            />
            <Text variant="label" tone={settings.ambient === 'off' ? 'muted' : 'default'}>
              {settings.ambient === 'off' ? t('ambient.choose') : t(`ambient.${settings.ambient}`)}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center justify-center gap-6">
          <RoundButton
            icon={RotateCcw}
            label={t('focus.reset')}
            disabled={timer.status === 'idle'}
            onPress={() => void reset()}
          />
          <Pressable
            testID="focus-toggle"
            accessibilityRole="button"
            accessibilityLabel={
              running
                ? t('focus.pause')
                : timer.status === 'paused'
                  ? t('focus.resume')
                  : t('focus.start')
            }
            onPress={running ? pause : () => void start()}
            className={cn(
              'size-20 items-center justify-center rounded-full active:scale-95',
              running ? 'bg-card' : timer.mode === 'focus' ? 'bg-primary' : 'bg-mint',
            )}
            style={{
              boxShadow: running ? undefined : `0 0 28px rgba(138, 124, 255, 0.55)`,
            }}
          >
            <Icon
              as={running ? Pause : Play}
              size={32}
              color={
                running
                  ? RING_COLOR[timer.mode]
                  : timer.mode === 'focus'
                    ? 'primary-foreground'
                    : 'ink'
              }
            />
          </Pressable>
          <RoundButton icon={SkipForward} label={t('focus.skip')} onPress={() => void skip()} />
        </View>

        <View className="items-center gap-2">
          <StarRow done={todays.length} dark={darkToday} goal={settings.dailyGoal} stamp={stamp} />
          <Text variant="caption" tone="muted" className="text-center">
            {todays.length >= settings.dailyGoal
              ? t('focus.goalReached', { count: todays.length })
              : t('focus.starHint', { done: todays.length, goal: settings.dailyGoal })}
          </Text>
        </View>

        {timer.mode === 'focus' && (
          <TaskDeck
            tasks={openTasks}
            subjects={subjects}
            activeTaskId={activeTask?.id ?? null}
            subjectId={subjectId}
            minutes={settings.focus}
            onChange={(id) => useFocusStore.getState().setActiveTask(id)}
            onPressTask={(id) => router.push({ pathname: '/task', params: { id } })}
            onPressFree={() =>
              openTasks.length === 0 ? router.push('/task') : sheet.current?.present()
            }
          />
        )}

        <Text variant="caption" tone="muted" className="text-center">
          {timer.mode !== 'focus'
            ? t(`focus.tips.${BREAK_TIPS[(timer.cycle + sessions.length) % BREAK_TIPS.length]!}`)
            : running && settings.keepStar
              ? t('focus.keepStarHint')
              : untilLong === 1
                ? t('focus.longNext', { minutes: settings.long })
                : t('focus.untilLong', { count: untilLong })}
        </Text>
      </ScrollView>
      <SubjectSheet ref={sheet} />
      <AmbientSheet ref={ambientSheet} onOpenChange={setPreviewing} />
    </View>
  )
}

function RoundButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof Play
  label: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="size-14 items-center justify-center rounded-full bg-card/80 active:scale-90"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      <Icon as={icon} size={22} color="foreground" />
    </Pressable>
  )
}
