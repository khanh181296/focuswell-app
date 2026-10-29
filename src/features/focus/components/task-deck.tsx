import * as Haptics from 'expo-haptics'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

import { BG, type Subject, type SubjectColor, type Task } from '../model'

const SWIPE = 70
const FLY = 420

/**
 * What the next focus run is for, as a stack of cards: the open tasks plus a free focus
 * card. Swipe the top card away to move to the next one (or back), tap it to edit the
 * task or, on the free card, to pick a subject.
 */
export function TaskDeck({
  tasks,
  subjects,
  activeTaskId,
  subjectId,
  minutes,
  onChange,
  onPressTask,
  onPressFree,
}: {
  tasks: Task[]
  subjects: Subject[]
  activeTaskId: string | null
  subjectId: string | null
  minutes: number
  onChange: (id: string | null) => void
  onPressTask: (id: string) => void
  onPressFree: () => void
}) {
  const { t } = useTranslation()
  const x = useSharedValue(0)
  const deck: (Task | null)[] = [null, ...tasks]
  const index = Math.max(
    0,
    deck.findIndex((item) => (item?.id ?? null) === activeTaskId),
  )
  const at = (offset: number) => deck[(index + offset + deck.length) % deck.length] ?? null
  const current = at(0)
  const subjectOf = (id: string | null) => subjects.find((subject) => subject.id === id) ?? null
  const colorOf = (task: Task | null) => subjectOf(task ? task.subjectId : subjectId)?.color ?? null
  const freeSubject = subjectOf(subjectId)

  const step = (direction: 1 | -1) => {
    void Haptics.selectionAsync()
    playEffect('whoosh')
    onChange(at(direction)?.id ?? null)
  }
  const press = () => (current ? onPressTask(current.id) : onPressFree())

  const pan = Gesture.Pan()
    .enabled(deck.length > 1)
    .activeOffsetX([-12, 12])
    .onUpdate((event) => {
      x.value = event.translationX
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) < SWIPE) {
        x.value = withTiming(0, { duration: 180 })
        return
      }
      const direction = event.translationX < 0 ? 1 : -1
      x.value = withTiming(-direction * FLY, { duration: 180 }, () => {
        scheduleOnRN(step, direction)
        x.value = 0
      })
    })
  const tap = Gesture.Tap().onEnd(() => {
    scheduleOnRN(press)
  })

  const top = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { rotate: `${interpolate(x.value, [-FLY, 0, FLY], [-14, 0, 14])}deg` },
    ],
  }))

  const color = colorOf(current)
  const ink = color ? 'text-ink' : 'text-white'
  const soft = color ? 'text-ink/70' : 'text-white/80'
  const title = current ? current.title : (freeSubject?.name ?? t('tasks.free'))
  const detail = current
    ? [
        t('tasks.progress', { done: current.done, estimate: current.estimate }),
        subjectOf(current.subjectId)?.name,
      ]
        .filter(Boolean)
        .join(' · ')
    : t('common.minutes', { count: minutes })
  const hint = deck.length > 1 ? t('tasks.deckHint') : t('tasks.deckAdd')

  return (
    <View style={{ height: 118 }} className="mx-2">
      {deck.length > 2 && (
        <Card
          color={colorOf(at(2))}
          className="opacity-50"
          style={{ transform: [{ rotate: '4deg' }], top: 14, left: 14, right: 14 }}
        />
      )}
      {deck.length > 1 && (
        <Card
          color={colorOf(at(1))}
          className="opacity-80"
          style={{ transform: [{ rotate: '-3deg' }], top: 7, left: 7, right: 7 }}
        />
      )}
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityValue={{ text: detail }}
          accessibilityHint={deck.length > 1 ? t('tasks.swipeHint') : undefined}
          accessibilityActions={
            deck.length > 1
              ? [{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]
              : [{ name: 'activate' }]
          }
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'activate') press()
            else step(event.nativeEvent.actionName === 'increment' ? 1 : -1)
          }}
          style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 96 }, top]}
        >
          <Card color={color} className="relative">
            <Text variant="caption" numberOfLines={1} className={soft}>
              {hint}
            </Text>
            <Text variant="h3" numberOfLines={1} className={cn('mt-1 text-xl', ink)}>
              {title}
            </Text>
            <View className="flex-row items-center gap-2">
              {current && <Pips done={current.done} estimate={current.estimate} light={!color} />}
              <Text variant="caption" numberOfLines={1} className={cn('shrink', soft)}>
                {detail}
              </Text>
            </View>
          </Card>
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

/** One small dot per estimated session, filled as they are done */
function Pips({ done, estimate, light }: { done: number; estimate: number; light: boolean }) {
  const shown = Math.min(estimate, 8)
  return (
    <View className="flex-row gap-1">
      {Array.from({ length: shown }, (_, index) => (
        <View
          key={index}
          className={cn(
            'size-2 rounded-full',
            index < done ? (light ? 'bg-white' : 'bg-ink') : light ? 'bg-white/30' : 'bg-ink/25',
          )}
        />
      ))}
    </View>
  )
}

function Card({
  color,
  className,
  style,
  children,
}: {
  color: SubjectColor | null
  className?: string
  style?: object
  children?: React.ReactNode
}) {
  return (
    <View
      className={cn(
        'absolute inset-x-0 top-0 h-24 rounded-xl px-4 py-3',
        color ? BG[color] : 'bg-violet',
        className,
      )}
      style={style}
    >
      {children}
    </View>
  )
}
