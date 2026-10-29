import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'

import { Text } from '@/components/ui'
import { type ColorToken, useThemeColors } from '@/lib/theme'

import { formatClock, type Mode } from '../model'

const SIZE = 248
const STROKE = 12
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Focus glows like a star; breaks cool down to mint and blue */
export const RING_COLOR: Record<Mode, ColorToken> = { focus: 'star', short: 'mint', long: 'blue' }

/**
 * The clock: an arc that burns down as time passes. `stamp` changes whenever a run ends:
 * the ring breathes out and a shooting star crosses it.
 */
export function TimerRing({
  mode,
  left,
  planned,
  caption,
  stamp,
}: {
  mode: Mode
  left: number
  planned: number
  caption: string
  stamp: number
}) {
  const { t } = useTranslation()
  const { colors } = useThemeColors()
  const pulse = useSharedValue(1)
  const shoot = useSharedValue(0)

  useEffect(() => {
    if (stamp === 0) return
    pulse.value = withSequence(
      withTiming(1.06, { duration: 220, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 520, easing: Easing.inOut(Easing.quad) }),
    )
    shoot.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
    )
  }, [stamp, pulse, shoot])

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }))
  const starStyle = useAnimatedStyle(() => ({
    opacity: shoot.value === 0 || shoot.value === 1 ? 0 : Math.sin(shoot.value * Math.PI),
    transform: [
      { translateX: -SIZE * 0.6 + shoot.value * SIZE * 1.2 },
      { translateY: -SIZE * 0.35 + shoot.value * SIZE * 0.5 },
      { rotate: '25deg' },
    ],
  }))

  const fraction = planned > 0 ? Math.min(1, Math.max(0, left / planned)) : 1
  const color = colors[RING_COLOR[mode]]

  return (
    <View className="items-center justify-center" style={{ height: SIZE + 24 }}>
      <Animated.View style={ringStyle}>
        <Svg width={SIZE} height={SIZE}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={colors.muted}
            strokeWidth={STROKE}
            fill="none"
          />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <Text
            accessibilityLabel={t('focus.timeLeft', { time: formatClock(left) })}
            className="font-outfit-semibold"
            style={{ fontSize: 58, lineHeight: 70, fontVariant: ['tabular-nums'] }}
          >
            {formatClock(left)}
          </Text>
          <Text tone="muted" numberOfLines={1} className="max-w-48 text-center">
            {caption}
          </Text>
        </View>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', flexDirection: 'row', alignItems: 'center' }, starStyle]}
      >
        <View className="h-0.5 w-20 rounded-full bg-star/40" />
        <Text className="text-xl text-star">✦</Text>
      </Animated.View>
    </View>
  )
}
