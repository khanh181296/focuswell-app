import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import {
  DEFAULT_SETTINGS,
  durationMs,
  type Mode,
  nextMode,
  type Session,
  type Subject,
  type SubjectColor,
  type TimerSettings,
} from './model'

export type TimerStatus = 'idle' | 'running' | 'paused'

export type Timer = {
  mode: Mode
  status: TimerStatus
  /** Epoch ms the running timer ends */
  endAt: number | null
  /** Time left while paused */
  left: number
  /** Length of the current run, fixed when it starts so settings changes don't rewrite it */
  planned: number
  /** Focus sessions finished in the current cycle */
  cycle: number
}

/** What a finished timer hands back, so the screen can celebrate */
export type Finished = { mode: Mode; next: Mode; session: Session | null }

/** Sessions kept on the device; about ten years of heavy daily use */
const MAX_SESSIONS = 20_000

const idle = (mode: Mode, settings: TimerSettings, cycle: number): Timer => ({
  mode,
  status: 'idle',
  endAt: null,
  left: durationMs(mode, settings),
  planned: durationMs(mode, settings),
  cycle,
})

type FocusState = {
  settings: TimerSettings
  timer: Timer
  sessions: Session[]
  subjects: Subject[]
  subjectId: string | null
  start: (now?: number) => void
  pause: (now?: number) => void
  reset: () => void
  setMode: (mode: Mode) => void
  skip: () => void
  /** Ends every timer whose time is up (also ones that ran out while the app was closed) */
  settle: (now?: number) => Finished[]
  updateSettings: (patch: Partial<TimerSettings>) => void
  setSubject: (id: string | null) => void
  saveSubject: (subject: { id?: string; name: string; color: SubjectColor }) => string
  deleteSubject: (id: string) => void
  deleteSession: (id: string) => void
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      timer: idle('focus', DEFAULT_SETTINGS, 0),
      sessions: [],
      subjects: [],
      subjectId: null,

      start: (now = Date.now()) => {
        const { timer, settings } = get()
        if (timer.status === 'running') return
        const planned = timer.status === 'paused' ? timer.planned : durationMs(timer.mode, settings)
        const left = timer.status === 'paused' ? timer.left : planned
        set({ timer: { ...timer, status: 'running', planned, endAt: now + left, left } })
      },

      pause: (now = Date.now()) => {
        const { timer } = get()
        if (timer.status !== 'running' || timer.endAt == null) return
        set({
          timer: { ...timer, status: 'paused', left: Math.max(0, timer.endAt - now), endAt: null },
        })
      },

      reset: () => {
        const { timer, settings } = get()
        set({ timer: idle(timer.mode, settings, timer.cycle) })
      },

      setMode: (mode) => {
        const { timer, settings } = get()
        set({ timer: idle(mode, settings, timer.cycle) })
      },

      skip: () => {
        const { timer, settings } = get()
        const next =
          timer.mode === 'focus' ? nextMode('focus', timer.cycle + 1, settings.longEvery) : 'focus'
        set({ timer: idle(next, settings, timer.mode === 'long' ? 0 : timer.cycle) })
      },

      settle: (now = Date.now()) => {
        const finished: Finished[] = []
        let { timer } = get()
        const { settings, subjectId } = get()
        const sessions: Session[] = []
        while (timer.status === 'running' && timer.endAt != null && timer.endAt <= now) {
          const endedAt = timer.endAt
          let session: Session | null = null
          let cycle = timer.cycle
          if (timer.mode === 'focus') {
            cycle += 1
            session = {
              id: newId(),
              endedAt,
              minutes: Math.round(timer.planned / 60_000),
              subjectId,
            }
            sessions.push(session)
          }
          const next = nextMode(timer.mode, cycle, settings.longEvery)
          if (timer.mode === 'long') cycle = 0
          finished.push({ mode: timer.mode, next, session })
          // A break may run on its own while the app is closed, but never a focus session:
          // the user has to be there to focus, so a late catch-up stops before it
          const caughtUp = now - endedAt > 5000
          const auto = next === 'focus' ? settings.autoFocus && !caughtUp : settings.autoBreak
          const planned = durationMs(next, settings)
          timer = auto
            ? {
                mode: next,
                status: 'running',
                endAt: endedAt + planned,
                left: planned,
                planned,
                cycle,
              }
            : idle(next, settings, cycle)
        }
        if (finished.length > 0) {
          set((state) => ({
            timer,
            sessions: [...state.sessions, ...sessions].slice(-MAX_SESSIONS),
          }))
        }
        return finished
      },

      updateSettings: (patch) => {
        const settings = { ...get().settings, ...patch }
        const { timer } = get()
        // An idle timer shows the new length straight away; a running one keeps its own
        set({
          settings,
          timer: timer.status === 'idle' ? idle(timer.mode, settings, timer.cycle) : timer,
        })
      },

      setSubject: (subjectId) => set({ subjectId }),

      saveSubject: ({ id, name, color }) => {
        const subjectId = id ?? newId()
        set((state) => ({
          subjects: id
            ? state.subjects.map((subject) => (subject.id === id ? { id, name, color } : subject))
            : [...state.subjects, { id: subjectId, name, color }],
        }))
        return subjectId
      },

      deleteSubject: (id) =>
        set((state) => ({
          subjects: state.subjects.filter((subject) => subject.id !== id),
          subjectId: state.subjectId === id ? null : state.subjectId,
          // Past sessions keep their minutes but lose the label
          sessions: state.sessions.map((session) =>
            session.subjectId === id ? { ...session, subjectId: null } : session,
          ),
        })),

      deleteSession: (id) =>
        set((state) => ({ sessions: state.sessions.filter((session) => session.id !== id) })),
    }),
    {
      name: 'focus',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      merge: (persisted, current) => {
        const saved = persisted as Partial<FocusState> | undefined
        return {
          ...current,
          ...saved,
          settings: { ...DEFAULT_SETTINGS, ...saved?.settings },
        }
      },
    },
  ),
)
