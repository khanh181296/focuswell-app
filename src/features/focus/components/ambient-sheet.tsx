import {
  CloudRain,
  Coffee,
  Flame,
  type LucideIcon,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { Icon, Sheet, type SheetRef, Text } from '@/components/ui'
import { cn } from '@/lib/utils'

import { type Ambient, AMBIENTS } from '../model'
import { useFocusStore } from '../store'

export const AMBIENT_ICON: Record<Ambient, LucideIcon> = {
  off: VolumeX,
  rain: CloudRain,
  cafe: Coffee,
  fire: Flame,
  ocean: Waves,
  white: Wind,
  brown: Wind,
}

/** Picks the background sound; it plays as a preview while the sheet is open */
export function AmbientSheet({
  ref,
  onOpenChange,
}: {
  ref: React.Ref<SheetRef>
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const ambient = useFocusStore((state) => state.settings.ambient)
  return (
    <Sheet
      ref={ref}
      title={t('ambient.title')}
      onChange={(index) => onOpenChange(index >= 0)}
      onDismiss={() => onOpenChange(false)}
    >
      <Text variant="caption" tone="muted" className="-mt-1 px-4 pb-3">
        {t('ambient.hint')}
      </Text>
      <View className="flex-row flex-wrap gap-2 px-4">
        {AMBIENTS.map((item) => {
          const selected = item === ambient
          return (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => useFocusStore.getState().updateSettings({ ambient: item })}
              className={cn(
                'w-[31%] grow items-center gap-1.5 rounded-xl py-3 active:opacity-80',
                selected ? 'bg-primary' : 'bg-muted',
              )}
            >
              <Icon
                as={AMBIENT_ICON[item]}
                size={22}
                color={selected ? 'primary-foreground' : 'muted-foreground'}
              />
              <Text
                variant="label"
                numberOfLines={1}
                className={selected ? 'text-primary-foreground' : 'text-foreground'}
              >
                {t(`ambient.${item}`)}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </Sheet>
  )
}
