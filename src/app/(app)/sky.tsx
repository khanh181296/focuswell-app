import { Lock, Share2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { ScrollView, useWindowDimensions, View } from 'react-native'

import { toast } from '@/components/feedback'
import { NightHeader } from '@/components/night/drawer'
import { NightSky } from '@/components/night/night-sky'
import { Button, Card, Icon, Text } from '@/components/ui'
import { ConstellationArt, CONSTELLATIONS, skyProgress, useFocusStore } from '@/features/focus'
import { shareText } from '@/lib/share'
import { cn } from '@/lib/utils'

/** The constellation collection: every day the goal is reached brings the next one closer */
export default function SkyScreen() {
  const { t } = useTranslation()
  const { width } = useWindowDimensions()
  const brightDays = useFocusStore((state) => state.brightDays.length)
  const goal = useFocusStore((state) => state.settings.dailyGoal)
  const { unlocked, next } = skyProgress(brightDays)
  const art = Math.min(150, (width - 40 - 12) / 2 - 24)
  const previous = next ? (CONSTELLATIONS[CONSTELLATIONS.indexOf(next) - 1]?.days ?? 0) : 0
  const progress = next ? (brightDays - previous) / (next.days - previous) : 1

  const share = async () => {
    const names = unlocked.map((item) => t(`sky.names.${item.id}`)).join(', ')
    const message = t('sky.shareText', {
      count: unlocked.length,
      total: CONSTELLATIONS.length,
      days: brightDays,
      names: names || '—',
    })
    const result = await shareText(message)
    if (result === 'copied') toast.success(t('share.copied'))
    if (result === 'failed') toast.error(t('share.failed'))
  }

  return (
    <View className="flex-1 bg-background">
      <NightSky />
      <NightHeader title={t('sky.title')} />
      <ScrollView contentContainerClassName="gap-5 px-5 pb-10 pt-2">
        <Card className="gap-3 p-5">
          <Text variant="h2">
            {t('sky.count', { count: unlocked.length, total: CONSTELLATIONS.length })}
          </Text>
          <Text tone="muted">{t('sky.brightDays', { count: brightDays, goal })}</Text>
          {next ? (
            <View className="gap-1.5">
              <View className="h-2 overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full bg-star"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </View>
              <Text variant="caption" tone="muted">
                {t('sky.next', {
                  name: t(`sky.names.${next.id}`),
                  count: next.days - brightDays,
                })}
              </Text>
            </View>
          ) : (
            <Text className="text-star">{t('sky.all')}</Text>
          )}
          {unlocked.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              icon={Share2}
              label={t('sky.share')}
              className="self-start"
              onPress={() => void share()}
            />
          )}
        </Card>

        <View className="flex-row flex-wrap gap-3">
          {CONSTELLATIONS.map((constellation) => {
            const lit = brightDays >= constellation.days
            return (
              <Card
                key={constellation.id}
                className={cn('items-center gap-1 p-3', !lit && 'opacity-70')}
                style={{ width: '48%', flexGrow: 1 }}
              >
                <ConstellationArt constellation={constellation} size={art} lit={lit} />
                <Text
                  variant="label"
                  numberOfLines={1}
                  className={lit ? 'text-foreground' : 'text-muted-foreground'}
                >
                  {t(`sky.names.${constellation.id}`)}
                </Text>
                {lit ? (
                  <Text variant="caption" tone="muted">
                    {t('sky.unlockedAt', { count: constellation.days })}
                  </Text>
                ) : (
                  <View className="flex-row items-center gap-1">
                    <Icon as={Lock} size={12} color="muted-foreground" />
                    <Text variant="caption" tone="muted">
                      {t('sky.needs', { count: constellation.days })}
                    </Text>
                  </View>
                )}
              </Card>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}
