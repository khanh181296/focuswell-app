import '@/global.css'
import '@/lib/theme/interop'
import '@/lib/i18n'

import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_600SemiBold,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend'
import { type Href, router, Stack, useNavigationContainerRef, usePathname } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorFallback } from '@/components/error-fallback'
import { usePremium } from '@/features/premium'
import { initAds, setAdsEnabled } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { setupQueryManagers } from '@/lib/api'
import { initFirebase, startPushNotifications } from '@/lib/firebase'
import { initMonitoring, navigationIntegration, wrapRoot } from '@/lib/monitoring'
import { useOtaUpdates } from '@/lib/ota'
import { onReminderOpened } from '@/lib/reminders'
import { initSound } from '@/lib/sound'
import { loadColorSchemePreference } from '@/lib/theme'
import { AppProviders } from '@/providers/app-providers'

export const ErrorBoundary = ErrorFallback

export const unstable_settings = { initialRouteName: '(app)' }

initMonitoring()
initFirebase()
void SplashScreen.preventAutoHideAsync()
loadColorSchemePreference()
setupQueryManagers()

function RootLayout() {
  const navigationRef = useNavigationContainerRef()
  const pathname = usePathname()
  const { i18n } = useTranslation()
  const plus = usePremium((state) => state.plus)
  const [fontsLoaded, fontError] = useFonts({
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    Lexend_700Bold,
  })
  useOtaUpdates()

  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef)
  }, [navigationRef])

  useEffect(() => {
    analytics.screen(pathname)
  }, [pathname])

  useEffect(() => {
    if (!fontsLoaded && !fontError) return
    void SplashScreen.hideAsync()
    // Consent form (where required) and the iOS tracking prompt, once the UI is visible
    void initAds()
    void initSound()
  }, [fontsLoaded, fontError])

  useEffect(() => {
    setAdsEnabled(!plus)
  }, [plus])

  // A tapped reminder or push opens the screen it points to
  useEffect(() => onReminderOpened((url) => router.push(url as Href)), [])
  useEffect(
    () => startPushNotifications(i18n.language, (url) => router.push(url as Href)),
    [i18n.language],
  )

  if (!fontsLoaded && !fontError) return null

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="subjects" />
        <Stack.Screen name="subject" />
        <Stack.Screen name="task" />
        <Stack.Screen name="about" />
        <Stack.Screen name="licenses" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="legal/[doc]" />
        <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
      </Stack>
    </AppProviders>
  )
}

export default wrapRoot(RootLayout)
