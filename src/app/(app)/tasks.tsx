import { router } from 'expo-router'
import { Check, ListTodo, Plus } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, View } from 'react-native'

import { NightHeader } from '@/components/night/drawer'
import { NightSky } from '@/components/night/night-sky'
import { Button, Card, Icon, Text } from '@/components/ui'
import { BG, type Task, useFocusStore } from '@/features/focus'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

/** Completed tasks shown before "show all" */
const DONE_PREVIEW = 5

export default function TasksScreen() {
  const { t } = useTranslation()
  const tasks = useFocusStore((state) => state.tasks)
  const subjects = useFocusStore((state) => state.subjects)
  const activeTaskId = useFocusStore((state) => state.activeTaskId)
  const [showAll, setShowAll] = useState(false)
  const open = tasks.filter((task) => !task.completed)
  const done = tasks.filter((task) => task.completed).reverse()
  const subjectOf = (id: string | null) => subjects.find((subject) => subject.id === id)

  const focusOn = (task: Task) => {
    useFocusStore.getState().setActiveTask(task.id)
    playEffect('tap')
    router.navigate('/')
  }

  const toggle = (task: Task) => {
    playEffect(task.completed ? 'tap' : 'win')
    useFocusStore.getState().toggleTask(task.id)
  }

  const row = (task: Task, index: number) => {
    const subject = subjectOf(task.subjectId)
    const active = task.id === activeTaskId
    return (
      <View
        key={task.id}
        className={cn(
          'flex-row items-center gap-3 px-4 py-3',
          index > 0 && 'border-t border-border',
        )}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={task.title}
          hitSlop={8}
          onPress={() => toggle(task)}
          className={cn(
            'size-7 items-center justify-center rounded-full border-2',
            task.completed ? 'border-mint bg-mint' : 'border-muted-foreground',
          )}
        >
          {task.completed && <Icon as={Check} size={16} strokeWidth={3} color="ink" />}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('tasks.editHint')}
          onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}
          className="flex-1 gap-0.5"
        >
          <Text
            numberOfLines={2}
            className={cn(task.completed && 'text-muted-foreground line-through')}
          >
            {task.title}
          </Text>
          <View className="flex-row items-center gap-2">
            {subject && <View className={cn('size-2.5 rounded-full', BG[subject.color])} />}
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {[t('tasks.progress', { done: task.done, estimate: task.estimate }), subject?.name]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </Pressable>
        {!task.completed && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('tasks.focusOn', { title: task.title })}
            onPress={() => focusOn(task)}
            className={cn(
              'h-9 items-center justify-center rounded-full px-3.5',
              active ? 'bg-star' : 'bg-muted',
            )}
          >
            <Text variant="label" className={active ? 'text-ink' : 'text-foreground'}>
              {active ? t('tasks.active') : t('tasks.focus')}
            </Text>
          </Pressable>
        )}
      </View>
    )
  }

  return (
    <View className="flex-1 bg-background">
      <NightSky />
      <NightHeader title={t('tasks.title')} />
      <ScrollView contentContainerClassName="gap-4 px-5 pb-28 pt-2">
        {open.length === 0 ? (
          <View className="items-center gap-3 px-6 py-16">
            <Icon as={ListTodo} size={44} color="star" />
            <Text variant="h3" className="text-center">
              {t('tasks.emptyTitle')}
            </Text>
            <Text tone="muted" className="text-center">
              {t('tasks.emptyBody')}
            </Text>
          </View>
        ) : (
          <Card>{open.map(row)}</Card>
        )}
        {done.length > 0 && (
          <View className="gap-2">
            <Text variant="label" tone="muted" className="px-1">
              {t('tasks.completed', { count: done.length })}
            </Text>
            <Card>{(showAll ? done : done.slice(0, DONE_PREVIEW)).map(row)}</Card>
            {done.length > DONE_PREVIEW && !showAll && (
              <Button variant="ghost" label={t('tasks.showAll')} onPress={() => setShowAll(true)} />
            )}
          </View>
        )}
      </ScrollView>
      <View className="absolute inset-x-5 bottom-6">
        <Button size="lg" icon={Plus} label={t('tasks.add')} onPress={() => router.push('/task')} />
      </View>
    </View>
  )
}
