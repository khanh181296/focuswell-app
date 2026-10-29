import { router } from 'expo-router'
import { Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, View } from 'react-native'

import { dialog } from '@/components/feedback'
import { NightHeader } from '@/components/night/drawer'
import { NightSky } from '@/components/night/night-sky'
import { Button, Card, Icon, SegmentedControl, Text } from '@/components/ui'
import {
  bestStreak,
  BG,
  formatMinutes,
  minutesByDay,
  minutesBySubject,
  type Session,
  sessionsOn,
  streak,
  totalMinutes,
  useFocusStore,
} from '@/features/focus'
import { cn, useToday } from '@/lib/utils'

type Range = 'week' | 'month'
const RANGE_DAYS: Record<Range, number> = { week: 7, month: 30 }
const CHART_HEIGHT = 150
const RECENT = 20

export default function StatsScreen() {
  const { t, i18n } = useTranslation()
  const today = useToday()
  const [range, setRange] = useState<Range>('week')
  const sessions = useFocusStore((state) => state.sessions)
  const subjects = useFocusStore((state) => state.subjects)
  const units = { h: t('units.h'), m: t('units.m') }

  if (sessions.length === 0) {
    return (
      <View className="flex-1 bg-background">
        <NightSky />
        <NightHeader title={t('tabs.stats')} />
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Text className="text-6xl text-star">✦</Text>
          <Text variant="h2" className="text-center">
            {t('stats.emptyTitle')}
          </Text>
          <Text tone="muted" className="text-center">
            {t('stats.emptyBody')}
          </Text>
          <Button
            className="mt-2"
            label={t('stats.emptyAction')}
            onPress={() => router.navigate('/')}
          />
        </View>
      </View>
    )
  }

  const days = minutesByDay(sessions, RANGE_DAYS[range])
  const rangeMinutes = days.reduce((sum, day) => sum + day.minutes, 0)
  const peak = Math.max(30, ...days.map((day) => day.minutes))
  const since = days[0]!.date.getTime()
  const rangeSessions = sessions.filter((session) => session.endedAt >= since)
  const bySubject = minutesBySubject(rangeSessions)
  const subjectTotal = Math.max(1, totalMinutes(rangeSessions))
  const recent = [...sessions].reverse().slice(0, RECENT)
  const subjectOf = (id: string | null) => subjects.find((subject) => subject.id === id)
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' })
  const dayMonth = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'numeric' })
  const time = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const remove = async (session: Session) => {
    const ok = await dialog.confirm({
      title: t('stats.deleteTitle'),
      message: t('stats.deleteBody', { minutes: session.minutes }),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (ok) useFocusStore.getState().deleteSession(session.id)
  }

  return (
    <View className="flex-1 bg-background">
      <NightSky />
      <NightHeader title={t('tabs.stats')} />
      <ScrollView contentContainerClassName="gap-5 px-5 pb-10 pt-2">
        <View className="flex-row flex-wrap gap-3">
          <Metric
            label={t('stats.today')}
            value={formatMinutes(totalMinutes(sessionsOn(sessions, today)), units)}
            dot="bg-star"
          />
          <Metric
            label={t(`stats.total.${range}`)}
            value={formatMinutes(rangeMinutes, units)}
            dot="bg-violet"
          />
          <Metric
            label={t('stats.streak')}
            value={t('stats.days', { count: streak(sessions) })}
            dot="bg-pink"
          />
          <Metric
            label={t('stats.best')}
            value={t('stats.days', { count: bestStreak(sessions) })}
            dot="bg-mint"
          />
        </View>

        <SegmentedControl
          options={[
            { value: 'week', label: t('stats.week') },
            { value: 'month', label: t('stats.month') },
          ]}
          value={range}
          onChange={setRange}
        />

        <Card className="p-4">
          <View
            accessible
            accessibilityLabel={t('stats.chartLabel', { time: formatMinutes(rangeMinutes, units) })}
            className="flex-row items-end"
            style={{ height: CHART_HEIGHT + 24, gap: range === 'week' ? 10 : 3 }}
          >
            {days.map((day, index) => {
              const isToday = day.day === today
              const height =
                day.minutes === 0 ? 4 : Math.max(10, (day.minutes / peak) * CHART_HEIGHT)
              return (
                <View key={day.day} className="flex-1 items-center justify-end">
                  {range === 'week' && day.minutes > 0 && (
                    <Text variant="caption" tone="muted" numberOfLines={1} adjustsFontSizeToFit>
                      {day.minutes}
                    </Text>
                  )}
                  <View
                    className={cn(
                      'w-full rounded-full',
                      day.minutes === 0 ? 'bg-muted' : isToday ? 'bg-star' : 'bg-violet',
                    )}
                    style={{ height }}
                  />
                  <Text
                    variant="caption"
                    tone={isToday ? 'default' : 'muted'}
                    numberOfLines={1}
                    className="mt-1.5"
                    style={{ fontSize: range === 'week' ? 12 : 9 }}
                  >
                    {range === 'week'
                      ? weekday.format(day.date)
                      : index % 5 === 4 || isToday
                        ? dayMonth.format(day.date)
                        : ' '}
                  </Text>
                </View>
              )
            })}
          </View>
        </Card>

        {bySubject.length > 0 && (
          <View className="gap-2">
            <Text variant="label" tone="muted">
              {t('stats.bySubject')}
            </Text>
            <Card className="gap-4 p-4">
              {bySubject.map(({ subjectId, minutes }) => {
                const subject = subjectOf(subjectId)
                return (
                  <View key={subjectId ?? 'none'} className="gap-1.5">
                    <View className="flex-row items-center gap-2">
                      <View
                        className={cn(
                          'size-3 rounded-full',
                          subject ? BG[subject.color] : 'bg-violet',
                        )}
                      />
                      <Text numberOfLines={1} className="flex-1">
                        {subject?.name ?? t('subjects.none')}
                      </Text>
                      <Text variant="label">{formatMinutes(minutes, units)}</Text>
                    </View>
                    <View className="h-2 overflow-hidden rounded-full bg-muted">
                      <View
                        className={cn(
                          'h-full rounded-full',
                          subject ? BG[subject.color] : 'bg-violet',
                        )}
                        style={{ width: `${Math.round((minutes / subjectTotal) * 100)}%` }}
                      />
                    </View>
                  </View>
                )
              })}
            </Card>
          </View>
        )}

        <View className="gap-2">
          <Text variant="label" tone="muted">
            {t('stats.recent')}
          </Text>
          <Card>
            {recent.map((session, index) => {
              const subject = subjectOf(session.subjectId)
              return (
                <View
                  key={session.id}
                  className={cn(
                    'min-h-14 flex-row items-center gap-3 px-4 py-2',
                    index > 0 && 'border-t border-border',
                  )}
                >
                  <View
                    className={cn('size-3 rounded-full', subject ? BG[subject.color] : 'bg-violet')}
                  />
                  <View className="flex-1">
                    <Text numberOfLines={1}>{subject?.name ?? t('subjects.none')}</Text>
                    <Text variant="caption" tone="muted">
                      {time.format(new Date(session.endedAt))}
                    </Text>
                  </View>
                  <Text variant="label">{formatMinutes(session.minutes, units)}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('stats.deleteTitle')}
                    hitSlop={10}
                    onPress={() => void remove(session)}
                  >
                    <Icon as={Trash2} size={18} color="muted-foreground" />
                  </Pressable>
                </View>
              )
            })}
          </Card>
        </View>
      </ScrollView>
    </View>
  )
}

function Metric({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <Card className="gap-1 p-4" style={{ width: '47%', flexGrow: 1 }}>
      <View className="flex-row items-center gap-2">
        <View className={cn('size-2 rounded-full', dot)} />
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit className="font-outfit-semibold text-2xl">
        {value}
      </Text>
    </Card>
  )
}
