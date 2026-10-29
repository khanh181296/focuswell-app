import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import {
  AWAY_GRACE_MS,
  DEFAULT_SETTINGS,
  type DimmedRun,
  durationMs,
  type Mode,
  nextMode,
  type Session,
  sessionDay,
  type Subject,
  type SubjectColor,
  type Task,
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
export type Finished = {
  mode: Mode
  next: Mode
  session: Session | null
  /** The day's goal was reached by this session; it joins the bright days */
  brightDay: boolean
  /** The active task just reached its estimate */
  taskDone: boolean
}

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
  tasks: Task[]
  activeTaskId: string | null
  /** Days (YYYY-MM-DD) the daily goal was reached, kept even if the goal changes later */
  brightDays: string[]
  /** When the app was left during a focus run, if it was */
  awayAt: number | null
  dimmed: DimmedRun[]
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
  saveTask: (task: {
    id?: string
    title: string
    estimate: number
    subjectId: string | null
  }) => string
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
  /** The task the next focus runs go to; it brings its subject along */
  setActiveTask: (id: string | null) => void
  /** The app went to the background */
  leave: (now?: number) => void
  /** The app is back; a focus run left for too long loses its star */
  comeBack: (now?: number) => 'dimmed' | 'kept' | null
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
      tasks: [],
      activeTaskId: null,
      brightDays: [],
      awayAt: null,
      dimmed: [],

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
          awayAt: null,
        })
      },

      reset: () => {
        const { timer, settings } = get()
        set({ timer: idle(timer.mode, settings, timer.cycle), awayAt: null })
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
        const { settings, subjectId, activeTaskId } = get()
        const sessions: Session[] = []
        const tasks = [...get().tasks]
        const brightDays = [...get().brightDays]
        const dayCount = new Map<string, number>()
        for (const session of get().sessions) {
          const day = sessionDay(session)
          dayCount.set(day, (dayCount.get(day) ?? 0) + 1)
        }
        while (timer.status === 'running' && timer.endAt != null && timer.endAt <= now) {
          const endedAt = timer.endAt
          let session: Session | null = null
          let cycle = timer.cycle
          let brightDay = false
          let taskDone = false
          if (timer.mode === 'focus') {
            cycle += 1
            const taskIndex = tasks.findIndex((task) => task.id === activeTaskId && !task.completed)
            session = {
              id: newId(),
              endedAt,
              minutes: Math.round(timer.planned / 60_000),
              subjectId,
              taskId: taskIndex >= 0 ? activeTaskId : null,
            }
            sessions.push(session)
            if (taskIndex >= 0) {
              const task = tasks[taskIndex]!
              tasks[taskIndex] = { ...task, done: task.done + 1 }
              taskDone = task.done + 1 === task.estimate
            }
            const day = sessionDay(session)
            const count = (dayCount.get(day) ?? 0) + 1
            dayCount.set(day, count)
            if (count >= settings.dailyGoal && !brightDays.includes(day)) {
              brightDays.push(day)
              brightDay = true
            }
          }
          const next = nextMode(timer.mode, cycle, settings.longEvery)
          if (timer.mode === 'long') cycle = 0
          finished.push({ mode: timer.mode, next, session, brightDay, taskDone })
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
            tasks,
            brightDays,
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
          tasks: state.tasks.map((task) =>
            task.subjectId === id ? { ...task, subjectId: null } : task,
          ),
        })),

      deleteSession: (id) =>
        set((state) => ({ sessions: state.sessions.filter((session) => session.id !== id) })),

      saveTask: ({ id, title, estimate, subjectId }) => {
        const taskId = id ?? newId()
        set((state) => ({
          tasks: id
            ? state.tasks.map((task) =>
                task.id === id ? { ...task, title, estimate, subjectId } : task,
              )
            : [
                ...state.tasks,
                {
                  id: taskId,
                  title,
                  estimate,
                  subjectId,
                  done: 0,
                  completed: false,
                  createdAt: Date.now(),
                },
              ],
          // Editing the active task keeps its subject in step
          subjectId: state.activeTaskId === taskId ? subjectId : state.subjectId,
        }))
        return taskId
      },

      toggleTask: (id) =>
        set((state) => {
          const task = state.tasks.find((item) => item.id === id)
          const completing = task ? !task.completed : false
          return {
            tasks: state.tasks.map((item) =>
              item.id === id ? { ...item, completed: !item.completed } : item,
            ),
            activeTaskId: completing && state.activeTaskId === id ? null : state.activeTaskId,
          }
        }),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
          activeTaskId: state.activeTaskId === id ? null : state.activeTaskId,
        })),

      leave: (now = Date.now()) => {
        const { timer, settings } = get()
        if (settings.keepStar && timer.status === 'running' && timer.mode === 'focus') {
          set({ awayAt: now })
        }
      },

      comeBack: (now = Date.now()) => {
        const { awayAt, timer, settings } = get()
        if (awayAt == null) return null
        const running = timer.status === 'running' && timer.mode === 'focus' && timer.endAt != null
        // Back in time, or the run had already ended before the grace was up: nothing lost
        if (!running || now - awayAt <= AWAY_GRACE_MS || timer.endAt! <= awayAt + AWAY_GRACE_MS) {
          set({ awayAt: null })
          return running ? 'kept' : null
        }
        const minutes = Math.round((awayAt - (timer.endAt! - timer.planned)) / 60_000)
        set((state) => ({
          awayAt: null,
          timer: idle('focus', settings, timer.cycle),
          dimmed: [...state.dimmed, { id: newId(), at: awayAt, minutes }].slice(-MAX_SESSIONS),
        }))
        return 'dimmed'
      },

      setActiveTask: (id) =>
        set((state) => {
          const task = state.tasks.find((item) => item.id === id)
          return {
            activeTaskId: task ? id : null,
            subjectId: task ? task.subjectId : state.subjectId,
          }
        }),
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
