import { Redirect, Tabs } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { DrawerHost } from '@/components/night/drawer'
import { useAppStore, useNotificationSync } from '@/features/app'

/** Main screens stay mounted side by side; the side drawer switches between them */
export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useAppStore((state) => state.onboarded)
  useNotificationSync()

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <View className="flex-1 bg-background">
      <Tabs tabBar={() => null} screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Tabs.Screen name="index" options={{ title: t('tabs.focus') }} />
        <Tabs.Screen name="tasks" options={{ title: t('tasks.title') }} />
        <Tabs.Screen name="stats" options={{ title: t('tabs.stats') }} />
        <Tabs.Screen name="sky" options={{ title: t('sky.title') }} />
        <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
      </Tabs>
      <DrawerHost />
    </View>
  )
}
