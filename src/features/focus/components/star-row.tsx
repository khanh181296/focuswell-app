import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'

import { useThemeColors } from '@/lib/theme'

const STAR = 'M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z'

/**
 * Today's goal as a row of stars: each finished session lights one. Sessions beyond the
 * goal add extra stars. The newest one flares when `stamp` changes.
 */
export function StarRow({
  done,
  dark,
  goal,
  stamp,
}: {
  done: number
  /** Runs lost today by leaving the app; they show as dark stars after the lit ones */
  dark: number
  goal: number
  stamp: number
}) {
  const count = Math.max(goal, done + dark)
  const size = count > 10 ? 18 : 24
  return (
    <View
      accessible
      accessibilityLabel={`${done}/${goal}${dark > 0 ? ` (−${dark})` : ''}`}
      className="flex-row flex-wrap justify-center"
      style={{ gap: count > 10 ? 6 : 10 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <StarIcon
          key={index}
          lit={index < done}
          out={index >= done && index < done + dark}
          bonus={index >= goal && index < done}
          size={size}
          flare={index === done - 1 ? stamp : 0}
        />
      ))}
    </View>
  )
}

function StarIcon({
  lit,
  out,
  bonus,
  size,
  flare,
}: {
  lit: boolean
  out: boolean
  bonus: boolean
  size: number
  flare: number
}) {
  const { colors } = useThemeColors()
  const scale = useSharedValue(1)
  useEffect(() => {
    if (flare === 0) return
    scale.value = withSequence(
      withTiming(1.8, { duration: 260, easing: Easing.out(Easing.back(3)) }),
      withTiming(1, { duration: 420 }),
    )
  }, [flare, scale])
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  const color = bonus ? colors.pink : colors.star
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={STAR}
          fill={lit ? color : out ? colors['muted-foreground'] : 'none'}
          fillOpacity={out ? 0.35 : 1}
          stroke={lit ? color : colors['muted-foreground']}
          strokeOpacity={lit ? 1 : 0.5}
          strokeWidth={1.5}
        />
      </Svg>
    </Animated.View>
  )
}
