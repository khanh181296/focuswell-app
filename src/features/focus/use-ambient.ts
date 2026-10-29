import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import { AppState } from 'react-native'

import { playMusic } from '@/lib/sound'

import type { Ambient } from './model'

/**
 * Plays the chosen background sound while the screen is in front: during a focus run, or
 * while `preview` is on (the picker is open). Leaving the screen or the app fades it out.
 */
export function useAmbient(ambient: Ambient, active: boolean) {
  const track = active && ambient !== 'off' ? ambient : null
  useFocusEffect(
    useCallback(() => {
      playMusic(track)
      const subscription = AppState.addEventListener('change', (state) =>
        playMusic(state === 'active' ? track : null),
      )
      return () => {
        subscription.remove()
        playMusic(null)
      }
    }, [track]),
  )
}
