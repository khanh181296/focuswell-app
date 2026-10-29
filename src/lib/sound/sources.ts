/** Focus backgrounds from tools/sound/ambient.py and effects from tools/sound/synth.py, free of third-party rights */
export const MUSIC = {
  rain: require('../../../assets/sounds/ambient-rain.m4a'),
  cafe: require('../../../assets/sounds/ambient-cafe.m4a'),
  fire: require('../../../assets/sounds/ambient-fire.m4a'),
  ocean: require('../../../assets/sounds/ambient-ocean.m4a'),
  white: require('../../../assets/sounds/ambient-white.m4a'),
  brown: require('../../../assets/sounds/ambient-brown.m4a'),
} as const

export const EFFECTS = {
  win: require('../../../assets/sounds/win.m4a'),
  tap: require('../../../assets/sounds/tap.m4a'),
  add: require('../../../assets/sounds/add.m4a'),
  timer: require('../../../assets/sounds/timer.m4a'),
  badge: require('../../../assets/sounds/badge.m4a'),
  whoosh: require('../../../assets/sounds/whoosh.m4a'),
} as const

export type MusicTrack = keyof typeof MUSIC
export type SoundEffect = keyof typeof EFFECTS
