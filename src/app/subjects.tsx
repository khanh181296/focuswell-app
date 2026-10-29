import { router } from 'expo-router'
import { ChevronRight, Plus, Tag } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Card, EmptyState, Icon, Text } from '@/components/ui'
import { BG, formatMinutes, minutesBySubject, useFocusStore } from '@/features/focus'
import { cn } from '@/lib/utils'

/** Every subject with its focus time; tap one to rename, recolour or delete it */
export default function SubjectsScreen() {
  const { t } = useTranslation()
  const subjects = useFocusStore((state) => state.subjects)
  const sessions = useFocusStore((state) => state.sessions)
  const totals = new Map(minutesBySubject(sessions).map((row) => [row.subjectId, row.minutes]))

  return (
    <SubScreen
      title={t('subjects.title')}
      footer={
        <View className="px-5 pb-4">
          <Button icon={Plus} label={t('subjects.add')} onPress={() => router.push('/subject')} />
        </View>
      }
    >
      {subjects.length === 0 ? (
        <EmptyState
          icon={Tag}
          title={t('subjects.emptyTitle')}
          description={t('subjects.emptyBody')}
        />
      ) : (
        <Card>
          {subjects.map((subject, index) => (
            <Pressable
              key={subject.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/subject', params: { id: subject.id } })}
              className={cn(
                'min-h-14 flex-row items-center gap-3 px-4 py-2 active:bg-muted',
                index > 0 && 'border-t border-border',
              )}
            >
              <View className={cn('size-6 rounded-full', BG[subject.color])} />
              <Text numberOfLines={1} className="flex-1">
                {subject.name}
              </Text>
              <Text variant="label" tone="muted">
                {formatMinutes(totals.get(subject.id) ?? 0, { h: t('units.h'), m: t('units.m') })}
              </Text>
              <Icon as={ChevronRight} size={18} color="muted-foreground" />
            </Pressable>
          ))}
        </Card>
      )}
    </SubScreen>
  )
}
