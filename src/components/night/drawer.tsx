import * as Haptics from 'expo-haptics'
import { router, usePathname } from 'expo-router'
import {
  ChartColumnBig,
  Crown,
  ListTodo,
  type LucideIcon,
  Menu,
  Moon,
  Settings2,
  Sparkles,
  Sun,
  Tag,
  Timer,
} from 'lucide-react-native'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { create } from 'zustand'

import { BRAND } from '@/brand'
import { Icon, Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { useColorSchemePreference, useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'

import { NightSky } from './night-sky'

/** `shown` stays true while the panel slides away, so it can animate out */
const useDrawer = create<{ open: boolean; shown: boolean }>(() => ({ open: false, shown: false }))
const openDrawer = () => {
  void Haptics.selectionAsync()
  playEffect('whoosh')
  useDrawer.setState({ open: true, shown: true })
}
const closeDrawer = () => useDrawer.setState({ open: false })
const hideDrawer = () => useDrawer.setState({ shown: false })

type Item = {
  href: '/' | '/tasks' | '/stats' | '/sky' | '/settings' | '/subjects' | '/premium'
  label: string
  icon: LucideIcon
}

/**
 * Focuswell's navigation: a side drawer that slides in over a dimmed sky, instead of a
 * tab bar. Mount once in the app layout; open it from any screen header.
 */
export function DrawerHost() {
  const { t } = useTranslation()
  const open = useDrawer((state) => state.open)
  const shown = useDrawer((state) => state.shown)
  const { colors } = useThemeColors()
  const pathname = usePathname()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const panel = Math.min(320, width * 0.8)
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withTiming(
      open ? 1 : 0,
      { duration: open ? 260 : 200, easing: Easing.out(Easing.cubic) },
      (done) => {
        if (done && !open) scheduleOnRN(hideDrawer)
      },
    )
  }, [open, progress])

  // Android back closes the drawer before leaving the screen
  useEffect(() => {
    if (!open) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeDrawer()
      return true
    })
    return () => subscription.remove()
  }, [open])

  const shade = useAnimatedStyle(() => ({ opacity: progress.value * 0.6 }))
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value - 1) * (panel + 20) }],
  }))

  if (!shown) return null

  const items: Item[] = [
    { href: '/', label: t('tabs.focus'), icon: Timer },
    { href: '/tasks', label: t('tasks.title'), icon: ListTodo },
    { href: '/stats', label: t('tabs.stats'), icon: ChartColumnBig },
    { href: '/sky', label: t('sky.title'), icon: Sparkles },
    { href: '/subjects', label: t('subjects.title'), icon: Tag },
    { href: '/settings', label: t('tabs.settings'), icon: Settings2 },
    { href: '/premium', label: t('settings.premium', { app: BRAND.name }), icon: Crown },
  ]

  const go = (href: Item['href']) => {
    closeDrawer()
    if (href === pathname) return
    playEffect('tap')
    // Main screens swap in place; extras open on top so Back returns here
    if (href === '/subjects' || href === '/premium') router.push(href)
    else router.navigate(href)
  }

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, shade]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          className="flex-1"
          onPress={closeDrawer}
        />
      </Animated.View>
      <Animated.View accessibilityViewIsModal style={[styles.panel, { width: panel }, slide]}>
        <View
          className="flex-1 overflow-hidden rounded-r-2xl bg-background"
          style={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16 }}
        >
          <NightSky />
          <View className="flex-row items-center gap-3 px-6 pb-6">
            <View className="size-11 items-center justify-center rounded-full bg-star">
              <Icon as={Moon} size={22} color="ink" />
            </View>
            <View>
              <Text variant="h3">{BRAND.name}</Text>
              <Text variant="caption" tone="muted">
                {t('drawer.tagline')}
              </Text>
            </View>
          </View>
          <View className="gap-1 px-3">
            {items.map((item) => {
              const active = item.href === pathname
              return (
                <Pressable
                  key={item.href}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => go(item.href)}
                  className={cn(
                    'h-12 flex-row items-center gap-3 rounded-full px-4 active:bg-muted',
                    active && 'bg-primary',
                  )}
                >
                  <Icon
                    as={item.icon}
                    size={20}
                    color={active ? 'primary-foreground' : 'muted-foreground'}
                  />
                  <Text
                    className={cn(
                      'font-outfit-medium',
                      active ? 'text-primary-foreground' : 'text-foreground',
                    )}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          <View className="flex-1" />
          <ThemeToggle />
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0 },
})

/** Night or dawn, right from the drawer */
function ThemeToggle() {
  const { t } = useTranslation()
  const { scheme } = useThemeColors()
  const { setPreference } = useColorSchemePreference()
  const dark = scheme === 'dark'
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => setPreference(dark ? 'light' : 'dark')}
      className="mx-3 h-12 flex-row items-center gap-3 rounded-full border border-border px-4 active:bg-muted"
    >
      <Icon as={dark ? Sun : Moon} size={20} color="star" />
      <Text>{dark ? t('drawer.dawn') : t('drawer.night')}</Text>
    </Pressable>
  )
}

/** Screen header: the drawer button, a title and an optional right-hand action */
export function NightHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  return (
    <View className="flex-row items-center gap-3 px-4 pb-2" style={{ paddingTop: insets.top + 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('drawer.open')}
        hitSlop={8}
        onPress={openDrawer}
        className="size-11 items-center justify-center rounded-full bg-card/70 active:scale-90"
      >
        <Icon as={Menu} size={22} />
      </Pressable>
      <Text variant="label" tone="muted" numberOfLines={1} className="flex-1 text-center">
        {title}
      </Text>
      <View className="size-11 items-center justify-center">{right}</View>
    </View>
  )
}
