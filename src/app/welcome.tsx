import { router } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, ScrollView, View } from 'react-native'
import Animated, { FadeInRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BRAND } from '@/brand'
import { toast } from '@/components/feedback'
import { Float } from '@/components/motion'
import { Button, Card, Chip, Switch, Text } from '@/components/ui'
import { appReminders, useAppStore } from '@/features/app'
import { changeLanguage, LANGUAGES, useLanguage } from '@/lib/i18n'
import { enableReminders } from '@/lib/reminders'
import { entering } from '@/lib/utils'

/** First launch: language and reminders. Apps add their own steps after these. */
export default function WelcomeScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { language } = useLanguage()
  const [reminders, setReminders] = useState(Platform.OS !== 'web')

  const finish = async () => {
    const app = useAppStore.getState()
    if (reminders) {
      const granted = await enableReminders(appReminders(new Date(), true))
      app.setRemindersEnabled(granted)
      if (!granted) toast.info(t('settings.remindersDenied'))
    }
    app.setOnboarded(true)
    router.replace('/')
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-4">
        <Animated.View entering={entering(FadeInRight)}>
          <View className="gap-5">
            <View className="items-center gap-2">
              <Float>
                <Text className="text-7xl">{BRAND.emoji}</Text>
              </Float>
              <Text variant="h1" className="text-center">
                {t('welcome.languageTitle', { app: BRAND.name })}
              </Text>
              <Text tone="muted" className="text-center">
                {t('welcome.languageHint')}
              </Text>
            </View>
            <View className="gap-2">
              {LANGUAGES.map((item) => (
                <Chip
                  key={item.code}
                  className="justify-center"
                  label={item.label}
                  selected={item.code === language}
                  onPress={() => void changeLanguage(item.code)}
                />
              ))}
            </View>
            {Platform.OS !== 'web' && (
              <Card>
                <View className="flex-row items-center gap-3 px-4 py-3">
                  <View className="flex-1">
                    <Text>🔔 {t('settings.reminders')}</Text>
                    <Text variant="caption" tone="muted">
                      {t('welcome.remindersHint')}
                    </Text>
                  </View>
                  <Switch
                    value={reminders}
                    onValueChange={setReminders}
                    accessibilityLabel={t('settings.reminders')}
                  />
                </View>
              </Card>
            )}
          </View>
        </Animated.View>
      </ScrollView>
      <View className="px-6" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button
          size="lg"
          label={t('welcome.start')}
          onPress={() => void finish()}
          testID="welcome-next"
        />
      </View>
    </View>
  )
}
