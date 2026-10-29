import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { type Finished, useFocusStore } from './store'

const KEEP_AWAKE_TAG = 'focus-timer'

/**
 * Drives the on-screen clock: ticks while running, settles timers that ran out (even while
 * the app was away) and keeps the screen on during a run when the user asked for it.
 * `onFinish` gets the finished runs and whether they ended just now (worth celebrating);
 * `onDimmed` runs when a focus run was lost because the app was left for too long.
 */
export function useTimer(
  onFinish: (finished: Finished[], live: boolean) => void,
  onDimmed: () => void,
) {
  const timer = useFocusStore((state) => state.timer)
  const keepAwake = useFocusStore((state) => state.settings.keepAwake)
  const [now, setNow] = useState(() => Date.now())
  const [focused, setFocused] = useState(true)
  const finish = useRef(onFinish)
  const dim = useRef(onDimmed)
  useEffect(() => {
    finish.current = onFinish
    dim.current = onDimmed
  }, [onFinish, onDimmed])

  const settle = useCallback(() => {
    const current = Date.now()
    // Coming back too late puts the star out before the run could count
    if (useFocusStore.getState().comeBack(current) === 'dimmed') dim.current()
    const endAt = useFocusStore.getState().timer.endAt
    const finished = useFocusStore.getState().settle(current)
    setNow(current)
    if (finished.length > 0) finish.current(finished, endAt != null && current - endAt < 5000)
  }, [])

  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      settle()
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') settle()
      })
      return () => {
        setFocused(false)
        subscription.remove()
      }
    }, [settle]),
  )

  const running = timer.status === 'running'
  useEffect(() => {
    if (!running || !focused) return
    const id = setInterval(settle, 250)
    return () => clearInterval(id)
  }, [running, focused, settle])

  useEffect(() => {
    if (!running || !keepAwake || !focused) return
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined)
    return () => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined)
    }
  }, [running, keepAwake, focused])

  const left = running && timer.endAt != null ? Math.max(0, timer.endAt - now) : timer.left
  return { timer, left }
}
