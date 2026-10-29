import Svg, { Circle, Line } from 'react-native-svg'

import { useThemeColors } from '@/lib/theme'

import type { Constellation } from '../constellations'

/** A constellation drawn as glowing stars joined by thin lines; locked ones are faint dots */
export function ConstellationArt({
  constellation,
  size,
  lit,
}: {
  constellation: Constellation
  size: number
  lit: boolean
}) {
  const { colors } = useThemeColors()
  const pad = 10
  const at = (value: number) => pad + (value / 100) * (size - pad * 2)
  const star = lit ? colors.star : colors['muted-foreground']
  return (
    <Svg width={size} height={size}>
      {lit &&
        constellation.lines.map(([a, b], index) => {
          const from = constellation.stars[a]!
          const to = constellation.stars[b]!
          return (
            <Line
              key={index}
              x1={at(from[0])}
              y1={at(from[1])}
              x2={at(to[0])}
              y2={at(to[1])}
              stroke={colors.star}
              strokeOpacity={0.45}
              strokeWidth={1.5}
            />
          )
        })}
      {constellation.stars.map(([x, y], index) => (
        <Circle
          key={`glow-${index}`}
          cx={at(x)}
          cy={at(y)}
          r={lit ? 6 : 0}
          fill={star}
          opacity={0.18}
        />
      ))}
      {constellation.stars.map(([x, y], index) => (
        <Circle
          key={index}
          cx={at(x)}
          cy={at(y)}
          r={lit ? 2.8 : 1.8}
          fill={star}
          opacity={lit ? 1 : 0.4}
        />
      ))}
    </Svg>
  )
}
