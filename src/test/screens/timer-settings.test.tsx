import { act, fireEvent, screen } from '@testing-library/react-native'

import { useAppStore } from '@/features/app'
import { DEFAULT_SETTINGS, useFocusStore } from '@/features/focus'
import { TimerSettingsSection } from '@/features/settings'

import { renderScreen } from '../render'

const step = (label: string, actionName: 'increment' | 'decrement') => {
  const stepper = screen
    .getAllByRole('adjustable')
    .find((node) => node.props.accessibilityLabel === label)
  fireEvent(stepper!, 'accessibilityAction', { nativeEvent: { actionName } })
}

describe('TimerSettingsSection', () => {
  beforeEach(() => {
    useFocusStore.setState({ settings: { ...DEFAULT_SETTINGS } })
    useAppStore.setState({ remindersEnabled: true })
  })

  it('steps lengths within their limits and toggles automation', async () => {
    await renderScreen(<TimerSettingsSection />)
    step('Focus', 'increment')
    expect(useFocusStore.getState().settings.focus).toBe(30)
    step('Short break', 'decrement')
    expect(useFocusStore.getState().settings.short).toBe(4)
    await act(async () => {
      useFocusStore.setState({ settings: { ...DEFAULT_SETTINGS, focus: 90 } })
    })
    step('Focus', 'increment')
    expect(useFocusStore.getState().settings.focus).toBe(90)
    fireEvent(screen.getByLabelText('Start breaks on their own'), 'valueChange', false)
    expect(useFocusStore.getState().settings.autoBreak).toBe(false)
  })

  it('hides the reminder time while the daily reminder is off', async () => {
    useAppStore.setState({ remindersEnabled: false })
    await renderScreen(<TimerSettingsSection />)
    expect(screen.queryByText('Reminder time')).toBeNull()
  })
})
