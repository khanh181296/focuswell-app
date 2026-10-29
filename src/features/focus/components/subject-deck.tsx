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

import { BG, type Subject } from '../model'

const SWIPE = 70
const FLY = 420

/**
 * The subject for the next run as a stack of cards. Swipe the top card away to move to the
 * next subject (or back), tap it to pick from the full list.
 */
export function SubjectDeck({
  subjects,
  subjectId,
  minutes,
  onChange,
  onPress,
}: {
  subjects: Subject[]
  subjectId: string | null
  minutes: number
  onChange: (id: string | null) => void
  onPress: () => void
}) {
  const { t } = useTranslation()
  const x = useSharedValue(0)
  // "No subject" is one more card in the loop
  const deck: (Subject | null)[] = [null, ...subjects]
  const index = Math.max(
    0,
    deck.findIndex((item) => (item?.id ?? null) === subjectId),
  )
  const at = (offset: number) => deck[(index + offset + deck.length) % deck.length] ?? null
  const current = at(0)

  const step = (direction: 1 | -1) => {
    void Haptics.selectionAsync()
    playEffect('whoosh')
    onChange(at(direction)?.id ?? null)
  }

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
    scheduleOnRN(onPress)
  })

  const top = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { rotate: `${interpolate(x.value, [-FLY, 0, FLY], [-14, 0, 14])}deg` },
    ],
  }))

  return (
    <View style={{ height: 118 }} className="mx-2">
      {deck.length > 2 && (
        <Card
          subject={at(2)}
          className="opacity-50"
          style={{ transform: [{ rotate: '4deg' }], top: 14, left: 14, right: 14 }}
        />
      )}
      {deck.length > 1 && (
        <Card
          subject={at(1)}
          className="opacity-80"
          style={{ transform: [{ rotate: '-3deg' }], top: 7, left: 7, right: 7 }}
        />
      )}
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={t('subjects.pick')}
          accessibilityValue={{ text: current?.name ?? t('subjects.none') }}
          accessibilityHint={deck.length > 1 ? t('subjects.swipeHint') : undefined}
          accessibilityActions={
            deck.length > 1
              ? [{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]
              : undefined
          }
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'activate') onPress()
            else step(event.nativeEvent.actionName === 'increment' ? 1 : -1)
          }}
          style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 96 }, top]}
        >
          <Card subject={current} className="relative">
            <Text variant="caption" className={current ? 'text-ink/70' : 'text-white/80'}>
              {deck.length > 1 ? t('subjects.deckHint') : t('subjects.deckAdd')}
            </Text>
            <Text
              variant="h3"
              numberOfLines={1}
              className={cn('mt-1 text-xl', current ? 'text-ink' : 'text-white')}
            >
              {current?.name ?? t('subjects.none')}
            </Text>
            <Text variant="caption" className={current ? 'text-ink/70' : 'text-white/80'}>
              {t('common.minutes', { count: minutes })}
            </Text>
          </Card>
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

function Card({
  subject,
  className,
  style,
  children,
}: {
  subject: Subject | null
  className?: string
  style?: object
  children?: React.ReactNode
}) {
  return (
    <View
      className={cn(
        'absolute inset-x-0 top-0 h-24 rounded-xl px-4 py-3',
        subject ? BG[subject.color] : 'bg-violet',
        className,
      )}
      style={style}
    >
      {children}
    </View>
  )
}
