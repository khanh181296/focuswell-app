import { DEFAULT_SETTINGS } from './model'
import { useFocusStore } from './store'

const MIN = 60_000
const T0 = new Date(2026, 9, 29, 9).getTime()

beforeEach(() => {
  useFocusStore.setState({
    settings: { ...DEFAULT_SETTINGS, autoBreak: true, autoFocus: false },
    sessions: [],
    subjects: [],
    subjectId: null,
  })
  useFocusStore.getState().setMode('focus')
  useFocusStore.setState((state) => ({ timer: { ...state.timer, cycle: 0 } }))
})

const store = () => useFocusStore.getState()

describe('focus timer', () => {
  it('runs, pauses and resumes from where it stopped', () => {
    store().start(T0)
    expect(store().timer.endAt).toBe(T0 + 25 * MIN)
    store().pause(T0 + 10 * MIN)
    expect(store().timer).toMatchObject({ status: 'paused', left: 15 * MIN, endAt: null })
    store().start(T0 + 30 * MIN)
    expect(store().timer.endAt).toBe(T0 + 45 * MIN)
  })

  it('logs a finished session and starts the break on its own', () => {
    store().setSubject('maths')
    store().start(T0)
    const finished = store().settle(T0 + 25 * MIN + 100)
    expect(finished).toHaveLength(1)
    expect(finished[0]).toMatchObject({ mode: 'focus', next: 'short' })
    expect(store().sessions).toEqual([
      expect.objectContaining({ minutes: 25, subjectId: 'maths', endedAt: T0 + 25 * MIN }),
    ])
    expect(store().timer).toMatchObject({
      mode: 'short',
      status: 'running',
      endAt: T0 + 30 * MIN,
      cycle: 1,
    })
  })

  it('does nothing before the time is up', () => {
    store().start(T0)
    expect(store().settle(T0 + 24 * MIN)).toEqual([])
    expect(store().sessions).toEqual([])
  })

  it('catches up after the app was closed, but never runs a focus session alone', () => {
    useFocusStore.getState().updateSettings({ autoFocus: true })
    store().start(T0)
    const finished = store().settle(T0 + 3 * 60 * MIN)
    expect(finished.map((item) => item.mode)).toEqual(['focus', 'short'])
    expect(store().sessions).toHaveLength(1)
    expect(store().timer).toMatchObject({ mode: 'focus', status: 'idle' })
  })

  it('gives a long break after the set number of sessions, then starts a new cycle', () => {
    useFocusStore.getState().updateSettings({ longEvery: 2, autoBreak: false })
    store().start(T0)
    store().settle(T0 + 25 * MIN)
    expect(store().timer).toMatchObject({ mode: 'short', status: 'idle' })
    store().setMode('focus')
    store().start(T0 + 40 * MIN)
    store().settle(T0 + 65 * MIN)
    expect(store().timer).toMatchObject({ mode: 'long', cycle: 2 })
    store().start(T0 + 70 * MIN)
    store().settle(T0 + 85 * MIN)
    expect(store().timer).toMatchObject({ mode: 'focus', cycle: 0 })
  })

  it('keeps a running length when settings change, but an idle timer follows them', () => {
    store().start(T0)
    store().updateSettings({ focus: 50 })
    expect(store().timer.endAt).toBe(T0 + 25 * MIN)
    store().settle(T0 + 25 * MIN)
    expect(store().sessions[0]!.minutes).toBe(25)
    store().setMode('focus')
    expect(store().timer.left).toBe(50 * MIN)
  })

  it('skipping or resetting a focus run saves nothing', () => {
    store().start(T0)
    store().reset()
    expect(store().timer).toMatchObject({ status: 'idle', left: 25 * MIN })
    store().start(T0)
    store().skip()
    expect(store().timer).toMatchObject({ mode: 'short', status: 'idle' })
    expect(store().sessions).toEqual([])
  })

  it('deleting a subject keeps its sessions without the label', () => {
    const id = store().saveSubject({ name: 'Maths', color: 'pink' })
    store().setSubject(id)
    store().start(T0)
    store().settle(T0 + 25 * MIN)
    store().deleteSubject(id)
    expect(store().subjectId).toBeNull()
    expect(store().sessions[0]!.subjectId).toBeNull()
  })
})

describe('focus timer edge cases', () => {
  it('ignores a second start and a pause while idle', () => {
    store().pause(T0)
    expect(store().timer.status).toBe('idle')
    store().start(T0)
    store().start(T0 + MIN)
    expect(store().timer.endAt).toBe(T0 + 25 * MIN)
  })

  it('starts the next focus run on its own when asked, right after a live break', () => {
    store().updateSettings({ autoFocus: true })
    store().setMode('short')
    store().start(T0)
    store().settle(T0 + 5 * MIN + 1000)
    expect(store().timer).toMatchObject({ mode: 'focus', status: 'running' })
  })

  it('renames and recolours a subject', () => {
    const id = store().saveSubject({ name: 'Maths', color: 'pink' })
    store().saveSubject({ id, name: 'Algebra', color: 'blue' })
    expect(store().subjects).toEqual([{ id, name: 'Algebra', color: 'blue' }])
  })

  it('deletes one session', () => {
    store().start(T0)
    store().settle(T0 + 25 * MIN)
    store().deleteSession(store().sessions[0]!.id)
    expect(store().sessions).toEqual([])
  })

  it('skipping a long break starts a fresh cycle', () => {
    store().setMode('long')
    store().skip()
    expect(store().timer).toMatchObject({ mode: 'focus', cycle: 0 })
  })
})

describe('tasks and bright days', () => {
  beforeEach(() => useFocusStore.setState({ tasks: [], activeTaskId: null, brightDays: [] }))

  it('counts finished sessions towards the active task and flags the estimate', () => {
    const id = store().saveTask({ title: 'Chapter 3', estimate: 2, subjectId: 'maths' })
    store().setActiveTask(id)
    expect(store().subjectId).toBe('maths')
    store().start(T0)
    expect(store().settle(T0 + 25 * MIN)[0]).toMatchObject({ taskDone: false })
    store().setMode('focus')
    store().start(T0 + 30 * MIN)
    expect(store().settle(T0 + 55 * MIN)[0]).toMatchObject({ taskDone: true })
    expect(store().tasks[0]).toMatchObject({ done: 2 })
    expect(store().sessions.every((session) => session.taskId === id)).toBe(true)
  })

  it('completing the active task frees the next run', () => {
    const id = store().saveTask({ title: 'Report', estimate: 1, subjectId: null })
    store().setActiveTask(id)
    store().toggleTask(id)
    expect(store().activeTaskId).toBeNull()
    store().toggleTask(id)
    expect(store().tasks[0]!.completed).toBe(false)
    store().deleteTask(id)
    expect(store().tasks).toEqual([])
  })

  it('marks a bright day once, when the daily goal is reached', () => {
    store().updateSettings({ dailyGoal: 2, autoBreak: false })
    store().start(T0)
    expect(store().settle(T0 + 25 * MIN)[0]!.brightDay).toBe(false)
    store().setMode('focus')
    store().start(T0 + 30 * MIN)
    expect(store().settle(T0 + 55 * MIN)[0]!.brightDay).toBe(true)
    store().setMode('focus')
    store().start(T0 + 60 * MIN)
    expect(store().settle(T0 + 85 * MIN)[0]!.brightDay).toBe(false)
    expect(store().brightDays).toEqual(['2026-10-29'])
  })
})

describe('keep the star lit', () => {
  beforeEach(() => useFocusStore.setState({ awayAt: null, dimmed: [] }))

  it('forgives a quick look away', () => {
    store().start(T0)
    store().leave(T0 + MIN)
    expect(store().comeBack(T0 + MIN + 5000)).toBe('kept')
    expect(store().timer.status).toBe('running')
  })

  it('puts the star out after too long away', () => {
    store().start(T0)
    store().leave(T0 + 10 * MIN)
    expect(store().comeBack(T0 + 12 * MIN)).toBe('dimmed')
    expect(store().timer).toMatchObject({ mode: 'focus', status: 'idle' })
    expect(store().dimmed[0]).toMatchObject({ minutes: 10 })
    expect(store().settle(T0 + 30 * MIN)).toEqual([])
  })

  it('keeps a run that ended before the grace ran out', () => {
    store().start(T0)
    store().leave(T0 + 25 * MIN - 2000)
    expect(store().comeBack(T0 + 60 * MIN)).toBe('kept')
    expect(store().settle(T0 + 60 * MIN)).toHaveLength(2)
  })

  it('does nothing when switched off or during a break', () => {
    store().updateSettings({ keepStar: false })
    store().start(T0)
    store().leave(T0 + MIN)
    expect(store().awayAt).toBeNull()
    store().updateSettings({ keepStar: true })
    store().setMode('short')
    store().start(T0)
    store().leave(T0 + MIN)
    expect(store().comeBack(T0 + 3 * MIN)).toBeNull()
  })
})
