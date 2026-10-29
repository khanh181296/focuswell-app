import { router, useLocalSearchParams } from 'expo-router'
import { Minus, Plus, Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { dialog, toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Chip, Icon, Input, Text } from '@/components/ui'
import { TASK_ESTIMATE, useFocusStore } from '@/features/focus'
import { playEffect } from '@/lib/sound'

const MAX_TITLE = 60

/** Add or edit a task: what it is, how many sessions it should take and its subject */
export default function TaskScreen() {
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const existing = useFocusStore((state) => state.tasks.find((task) => task.id === id))
  const subjects = useFocusStore((state) => state.subjects)
  const currentSubject = useFocusStore((state) => state.subjectId)
  const [title, setTitle] = useState(existing?.title ?? '')
  const [estimate, setEstimate] = useState(existing?.estimate ?? 2)
  const [subjectId, setSubjectId] = useState<string | null>(
    existing ? existing.subjectId : currentSubject,
  )
  const [error, setError] = useState<string>()

  const save = () => {
    const trimmed = title.trim()
    if (!trimmed) {
      setError(t('tasks.titleRequired'))
      return
    }
    const store = useFocusStore.getState()
    const taskId = store.saveTask({ id: existing?.id, title: trimmed, estimate, subjectId })
    // A new task with nothing else on is the obvious next thing to focus on
    if (!existing && !store.activeTaskId) store.setActiveTask(taskId)
    playEffect('add')
    toast.success(t('tasks.saved'))
    router.back()
  }

  const remove = async () => {
    if (!existing) return
    const ok = await dialog.confirm({
      title: t('tasks.deleteTitle'),
      message: t('tasks.deleteBody'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (!ok) return
    useFocusStore.getState().deleteTask(existing.id)
    router.back()
  }

  const change = (direction: 1 | -1) =>
    setEstimate((value) =>
      Math.min(TASK_ESTIMATE.max, Math.max(TASK_ESTIMATE.min, value + direction)),
    )

  return (
    <SubScreen
      title={existing ? t('tasks.edit') : t('tasks.add')}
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
        label={t('tasks.name')}
        value={title}
        maxLength={MAX_TITLE}
        autoFocus={!existing}
        placeholder={t('tasks.placeholder')}
        error={error}
        returnKeyType="done"
        onSubmitEditing={save}
        onChangeText={(value) => {
          setTitle(value)
          setError(undefined)
        }}
      />
      <View className="gap-2">
        <Text variant="label">{t('tasks.estimate')}</Text>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('tasks.estimate')}
          accessibilityValue={{ text: t('tasks.sessions', { count: estimate }) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event) =>
            change(event.nativeEvent.actionName === 'increment' ? 1 : -1)
          }
          className="flex-row items-center gap-4"
        >
          <Pressable
            onPress={() => change(-1)}
            className="size-11 items-center justify-center rounded-full bg-secondary active:scale-90"
            style={{ opacity: estimate <= TASK_ESTIMATE.min ? 0.35 : 1 }}
          >
            <Icon as={Minus} size={20} color="secondary-foreground" />
          </Pressable>
          <View className="flex-1 items-center">
            <Text variant="h2">{t('tasks.sessions', { count: estimate })}</Text>
            <Text variant="caption" tone="muted">
              {t('tasks.about', {
                time: t('common.minutes', {
                  count: estimate * useFocusStore.getState().settings.focus,
                }),
              })}
            </Text>
          </View>
          <Pressable
            onPress={() => change(1)}
            className="size-11 items-center justify-center rounded-full bg-secondary active:scale-90"
            style={{ opacity: estimate >= TASK_ESTIMATE.max ? 0.35 : 1 }}
          >
            <Icon as={Plus} size={20} color="secondary-foreground" />
          </Pressable>
        </View>
      </View>
      <View className="gap-2">
        <Text variant="label">{t('subjects.title')}</Text>
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label={t('subjects.none')}
            selected={subjectId == null}
            onPress={() => setSubjectId(null)}
          />
          {subjects.map((subject) => (
            <Chip
              key={subject.id}
              label={subject.name}
              selected={subject.id === subjectId}
              onPress={() => setSubjectId(subject.id)}
            />
          ))}
          <Chip label={`+ ${t('subjects.add')}`} onPress={() => router.push('/subject')} />
        </View>
      </View>
    </SubScreen>
  )
}
