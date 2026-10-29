/**
 * Real constellations, simplified to their best-known outline (points on a 0–100 grid).
 * Each one unlocks after a number of "bright days" (days the daily goal was reached).
 */
export type ConstellationId =
  | 'crux'
  | 'cassiopeia'
  | 'lyra'
  | 'cygnus'
  | 'aquila'
  | 'taurus'
  | 'gemini'
  | 'orion'
  | 'leo'
  | 'ursaMajor'
  | 'scorpius'
  | 'draco'

export type Constellation = {
  id: ConstellationId
  /** Bright days needed to unlock it */
  days: number
  stars: readonly (readonly [number, number])[]
  /** Pairs of star indexes joined by a line */
  lines: readonly (readonly [number, number])[]
}

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: 'crux',
    days: 1,
    stars: [
      [50, 8],
      [50, 92],
      [18, 48],
      [82, 42],
      [64, 62],
    ],
    lines: [
      [0, 1],
      [2, 3],
    ],
  },
  {
    id: 'cassiopeia',
    days: 3,
    stars: [
      [6, 38],
      [26, 70],
      [50, 44],
      [72, 72],
      [94, 34],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: 'lyra',
    days: 5,
    stars: [
      [50, 8],
      [38, 40],
      [62, 42],
      [32, 84],
      [58, 86],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
  },
  {
    id: 'cygnus',
    days: 7,
    stars: [
      [50, 6],
      [50, 36],
      [50, 62],
      [50, 94],
      [14, 46],
      [86, 28],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 1],
      [1, 5],
    ],
  },
  {
    id: 'aquila',
    days: 10,
    stars: [
      [50, 14],
      [44, 42],
      [56, 46],
      [50, 90],
      [10, 38],
      [90, 56],
    ],
    lines: [
      [0, 2],
      [1, 2],
      [2, 3],
      [4, 1],
      [2, 5],
    ],
  },
  {
    id: 'taurus',
    days: 14,
    stars: [
      [8, 14],
      [40, 44],
      [50, 56],
      [62, 46],
      [92, 18],
      [54, 84],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
    ],
  },
  {
    id: 'gemini',
    days: 21,
    stars: [
      [30, 8],
      [62, 6],
      [28, 50],
      [62, 48],
      [18, 92],
      [44, 94],
      [72, 90],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [2, 4],
      [2, 5],
      [1, 3],
      [3, 6],
    ],
  },
  {
    id: 'orion',
    days: 30,
    stars: [
      [28, 10],
      [72, 14],
      [40, 50],
      [50, 52],
      [60, 54],
      [24, 92],
      [76, 88],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
    ],
  },
  {
    id: 'leo',
    days: 45,
    stars: [
      [18, 32],
      [28, 12],
      [44, 18],
      [44, 40],
      [30, 46],
      [62, 62],
      [92, 72],
      [72, 40],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [3, 7],
      [7, 6],
      [6, 5],
      [5, 3],
    ],
  },
  {
    id: 'ursaMajor',
    days: 60,
    stars: [
      [6, 30],
      [24, 24],
      [42, 32],
      [58, 40],
      [62, 70],
      [90, 74],
      [88, 42],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: 'scorpius',
    days: 90,
    stars: [
      [10, 18],
      [20, 30],
      [34, 36],
      [44, 50],
      [50, 70],
      [60, 86],
      [78, 92],
      [92, 78],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ],
  },
  {
    id: 'draco',
    days: 120,
    stars: [
      [8, 82],
      [24, 66],
      [40, 72],
      [50, 50],
      [70, 40],
      [80, 18],
      [92, 28],
      [86, 46],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
    ],
  },
]

/** Constellations unlocked with `brightDays` bright days, and the next one to aim for */
export function skyProgress(brightDays: number) {
  const unlocked = CONSTELLATIONS.filter((item) => brightDays >= item.days)
  const next = CONSTELLATIONS.find((item) => brightDays < item.days) ?? null
  return { unlocked, next }
}

/** The constellation that `brightDays` just unlocked, if that count is a threshold */
export const unlockedAt = (brightDays: number) =>
  CONSTELLATIONS.find((item) => item.days === brightDays) ?? null
