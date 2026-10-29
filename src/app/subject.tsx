import { router, useLocalSearchParams } from 'expo-router'
import { Check, Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { dialog, toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Chip, Icon, Input, Text } from '@/components/ui'
import { BG, SUBJECT_COLORS, type SubjectColor, useFocusStore } from '@/features/focus'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

const SUGGESTIONS = [
  'study',
  'work',
  'reading',
  'coding',
  'language',
  'writing',
  'exam',
  'music',
] as const
const MAX_NAME = 30

/** Add or edit a subject; a new one starts from a suggestion or the user's own words */
export default function SubjectScreen() {
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const existing = useFocusStore((state) => state.subjects.find((subject) => subject.id === id))
  const count = useFocusStore((state) => state.subjects.length)
  const [name, setName] = useState(existing?.name ?? '')
  const [color, setColor] = useState<SubjectColor>(
    existing?.color ?? SUBJECT_COLORS[count % SUBJECT_COLORS.length]!,
  )
  const [error, setError] = useState<string>()

  const save = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError(t('subjects.nameRequired'))
      return
    }
    const savedId = useFocusStore.getState().saveSubject({ id: existing?.id, name: trimmed, color })
    // A brand new subject is usually the one the user wants next
    if (!existing) useFocusStore.getState().setSubject(savedId)
    playEffect('add')
    toast.success(t('subjects.saved'))
    router.back()
  }

  const remove = async () => {
    if (!existing) return
    const ok = await dialog.confirm({
      title: t('subjects.deleteTitle', { name: existing.name }),
      message: t('subjects.deleteBody'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (!ok) return
    useFocusStore.getState().deleteSubject(existing.id)
    router.back()
  }

  return (
    <SubScreen
      title={existing ? t('subjects.edit') : t('subjects.add')}
      footer={
        <View className="flex-row gap-3 px-5 pb-4">
          {existing && (
            <Button
              variant="outline"
              icon={Trash2}
              label={t('common.delete')}
              onPress={() => void remove()}
            />
          )}
          <Button className="flex-1" label={t('common.save')} onPress={save} />
        </View>
      }
    >
      <Input
        label={t('subjects.name')}
        value={name}
        maxLength={MAX_NAME}
        autoFocus={!existing}
        placeholder={t('subjects.placeholder')}
        error={error}
        returnKeyType="done"
        onSubmitEditing={save}
        onChangeText={(value) => {
          setName(value)
          setError(undefined)
        }}
      />
      {!existing && (
        <View className="flex-row flex-wrap gap-2">
          {SUGGESTIONS.map((key) => (
            <Chip
              key={key}
              label={t(`subjects.suggest.${key}`)}
              selected={name === t(`subjects.suggest.${key}`)}
              onPress={() => {
                setName(t(`subjects.suggest.${key}`))
                setError(undefined)
              }}
            />
          ))}
        </View>
      )}
      <View className="gap-2">
        <Text variant="label">{t('subjects.color')}</Text>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-3">
          {SUBJECT_COLORS.map((item) => {
            const selected = item === color
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={t(`colors.${item}`)}
                onPress={() => setColor(item)}
                className={cn(
                  'size-12 items-center justify-center rounded-full',
                  BG[item],
                  selected && 'border-4 border-foreground',
                )}
              >
                {selected && <Icon as={Check} size={22} strokeWidth={3} color="ink" />}
              </Pressable>
            )
          })}
        </View>
      </View>
    </SubScreen>
  )
}
