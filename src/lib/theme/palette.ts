export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'warning',
  'border',
  'input',
  'ring',
  'overlay',
  'ink',
  'pink',
  'yellow',
  'blue',
  'mint',
  'lilac',
  'orange',
  'star',
  'violet',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '244 242 255',
    foreground: '26 29 66',
    card: '255 255 255',
    'card-foreground': '26 29 66',
    muted: '233 230 252',
    'muted-foreground': '98 94 145',
    primary: '106 92 230',
    'primary-foreground': '255 255 255',
    secondary: '230 226 255',
    'secondary-foreground': '50 44 120',
    destructive: '214 64 84',
    'destructive-foreground': '255 255 255',
    success: '30 150 110',
    warning: '214 140 30',
    border: '222 218 245',
    input: '205 200 235',
    ring: '240 170 50',
    overlay: '20 27 58',
    ink: '20 27 58',
    pink: '255 143 177',
    yellow: '255 214 107',
    blue: '120 176 255',
    mint: '110 220 180',
    lilac: '186 166 255',
    orange: '255 170 110',
    star: '255 200 107',
    violet: '122 108 240',
  },
  dark: {
    background: '14 19 44',
    foreground: '237 235 255',
    card: '30 37 80',
    'card-foreground': '237 235 255',
    muted: '38 46 92',
    'muted-foreground': '169 164 216',
    primary: '138 124 255',
    'primary-foreground': '255 255 255',
    secondary: '42 51 102',
    'secondary-foreground': '237 235 255',
    destructive: '255 120 140',
    'destructive-foreground': '20 27 58',
    success: '110 220 170',
    warning: '255 200 107',
    border: '52 61 115',
    input: '62 72 132',
    ring: '255 200 107',
    overlay: '5 8 20',
    ink: '20 27 58',
    pink: '255 143 177',
    yellow: '255 214 107',
    blue: '120 176 255',
    mint: '110 220 180',
    lilac: '186 166 255',
    orange: '255 170 110',
    star: '255 200 107',
    violet: '122 108 240',
  },
}

export function toRgb(channels: string, alpha = 1) {
  const [r, g, b] = channels.split(' ')
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getColors(scheme: ColorSchemeName) {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [token, toRgb(palette[scheme][token])]),
  ) as Record<ColorToken, string>
}
