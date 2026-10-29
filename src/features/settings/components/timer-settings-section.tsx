import { router } from 'expo-router'
import { Minus, Plus, Tag } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { Card, Divider, Icon, ListItem, Switch, Text } from '@/components/ui'
import { useAppStore } from '@/features/app'
import { clampSetting, LIMITS, type TimerSettings, useFocusStore } from '@/features/focus'

type NumberKey = keyof typeof LIMITS

/** Timer lengths, cycle, goal, automation and the daily nudge time */
export function TimerSettingsSection() {
  const { t } = useTranslation()
  const settings = useFocusStore((state) => state.settings)
  const remindersOn = useAppStore((state) => state.remindersEnabled)
  const update = (patch: Partial<TimerSettings>) => useFocusStore.getState().updateSettings(patch)

  const stepper = (key: NumberKey, unit: 'min' | 'count') => (
    <Stepper
      label={t(`timerSettings.${key}`)}
      value={settings[key]}
      text={unit === 'min' ? t('common.minutes', { count: settings[key] }) : String(settings[key])}
      onChange={(value) => update({ [key]: clampSetting(key, value) })}
      step={LIMITS[key].step}
      min={LIMITS[key].min}
      max={LIMITS[key].max}
    />
  )

  const toggle = (key: 'keepStar' | 'autoBreak' | 'autoFocus' | 'keepAwake') => (
    <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
      <View className="flex-1">
        <Text>{t(`timerSettings.${key}`)}</Text>
        <Text variant="caption" tone="muted">
          {t(`timerSettings.${key}Hint`)}
        </Text>
      </View>
      <Switch
        value={settings[key]}
        onValueChange={(value) => update({ [key]: value })}
        accessibilityLabel={t(`timerSettings.${key}`)}
      />
    </View>
  )

  return (
    <>
      <Text variant="label" tone="muted" className="-mb-2 px-1">
        {t('timerSettings.title')}
      </Text>
      <Card>
        {stepper('focus', 'min')}
        <Divider className="mx-4" />
        {stepper('short', 'min')}
        <Divider className="mx-4" />
        {stepper('long', 'min')}
        <Divider className="mx-4" />
        {stepper('longEvery', 'count')}
        <Divider className="mx-4" />
        {stepper('dailyGoal', 'count')}
      </Card>
      <Card>
        {toggle('keepStar')}
        <Divider className="mx-4" />
        {toggle('autoBreak')}
        <Divider className="mx-4" />
        {toggle('autoFocus')}
        <Divider className="mx-4" />
        {toggle('keepAwake')}
      </Card>
      <Card>
        <ListItem icon={Tag} title={t('subjects.title')} onPress={() => router.push('/subjects')} />
        {remindersOn && (
          <>
            <Divider className="mx-4" />
            <Stepper
              label={t('timerSettings.remindAt')}
              value={toMinutes(settings.remindAt)}
              text={settings.remindAt}
              step={15}
              min={0}
              max={24 * 60 - 15}
              wrap
              onChange={(value) => update({ remindAt: fromMinutes(value) })}
            />
          </>
        )}
      </Card>
    </>
  )
}

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}
const fromMinutes = (value: number) =>
  `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`

function Stepper({
  label,
  value,
  text,
  step,
  min,
  max,
  wrap = false,
  onChange,
}: {
  label: string
  value: number
  text: string
  step: number
  min: number
  max: number
  /** Past the end it goes round to the other end (times of day) */
  wrap?: boolean
  onChange: (value: number) => void
}) {
  const { t } = useTranslation()
  const move = (direction: 1 | -1) => {
    const next = value + direction * step
    if (wrap) onChange(next > max ? min : next < min ? max : next)
    else onChange(Math.min(max, Math.max(min, next)))
  }
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => move(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
      className="min-h-14 flex-row items-center gap-3 px-4 py-2"
    >
      <Text className="flex-1">{label}</Text>
      <StepButton
        icon={Minus}
        label={t('timerSettings.less')}
        disabled={!wrap && value <= min}
        onPress={() => move(-1)}
      />
      <Text
        variant="label"
        className="min-w-16 text-center"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {text}
      </Text>
      <StepButton
        icon={Plus}
        label={t('timerSettings.more')}
        disabled={!wrap && value >= max}
        onPress={() => move(1)}
      />
    </View>
  )
}

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof Plus
  label: string
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      className="size-9 items-center justify-center rounded-full bg-secondary active:scale-90"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      <Icon as={icon} size={18} strokeWidth={2.5} color="secondary-foreground" />
    </Pressable>
  )
}
