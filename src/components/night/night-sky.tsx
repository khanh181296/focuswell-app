import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'

import { useThemeColors } from '@/lib/theme'

/** Fixed star positions (percent of the area), so the sky looks the same on every visit */
const STARS = Array.from({ length: 34 }, (_, index) => {
  const a = Math.sin(index * 12.9898) * 43758.5453
  const b = Math.sin(index * 78.233) * 12345.6789
  const x = (a - Math.floor(a)) * 100
  const y = (b - Math.floor(b)) * 100
  return { x, y, size: index % 7 === 0 ? 3 : index % 3 === 0 ? 2 : 1.5, twinkle: index % 6 === 0 }
})

/**
 * A quiet field of stars behind a screen. A few of them twinkle slowly; nothing moves
 * fast, so it never pulls attention away from the work.
 */
export function NightSky({ height }: { height?: number }) {
  const { colors, scheme } = useThemeColors()
  const dot = scheme === 'dark' ? '#FFFFFF' : colors.primary
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, height ? { height } : null]}>
      {STARS.map((star, index) =>
        star.twinkle ? (
          <Twinkle key={index} star={star} color={dot} delay={index * 230} />
        ) : (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              borderRadius: star.size,
              backgroundColor: dot,
              opacity: scheme === 'dark' ? 0.55 : 0.25,
            }}
          />
        ),
      )}
    </View>
  )
}

function Twinkle({
  star,
  color,
  delay,
}: {
  star: (typeof STARS)[number]
  color: string
  delay: number
}) {
  const glow = useSharedValue(0.3)
  useEffect(() => {
    glow.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.3, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    )
  }, [glow, delay])
  const style = useAnimatedStyle(() => ({ opacity: glow.value }))
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: `${star.x}%`,
          top: `${star.y}%`,
          width: star.size + 1,
          height: star.size + 1,
          borderRadius: star.size,
          backgroundColor: color,
        },
        style,
      ]}
    />
  )
}
