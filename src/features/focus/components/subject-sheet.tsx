import { router } from 'expo-router'
import { Check, Plus, Tag } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'

import { Icon, Sheet, type SheetRef, Text } from '@/components/ui'
import { cn } from '@/lib/utils'

import { BG } from '../model'
import { useFocusStore } from '../store'

/** Picks what the next focus run is for; the list is managed on its own screen */
export function SubjectSheet({ ref }: { ref: React.Ref<SheetRef> }) {
  const { t } = useTranslation()
  const subjects = useFocusStore((state) => state.subjects)
  const subjectId = useFocusStore((state) => state.subjectId)

  const close = () => {
    if (ref && typeof ref === 'object') ref.current?.dismiss()
  }
  const pick = (id: string | null) => {
    useFocusStore.getState().setSubject(id)
    close()
  }

  return (
    <Sheet ref={ref} title={t('subjects.pick')}>
      <View className="gap-2 px-4">
        <Row label={t('subjects.none')} selected={subjectId == null} onPress={() => pick(null)} />
        {subjects.map((subject) => (
          <Row
            key={subject.id}
            label={subject.name}
            swatch={BG[subject.color]}
            selected={subject.id === subjectId}
            onPress={() => pick(subject.id)}
          />
        ))}
        <View className="mt-1 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              close()
              router.push('/subject')
            }}
            className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-primary active:opacity-80"
          >
            <Icon as={Plus} size={18} strokeWidth={2.5} color="primary-foreground" />
            <Text variant="label" className="text-primary-foreground">
              {t('subjects.add')}
            </Text>
          </Pressable>
          {subjects.length > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                close()
                router.push('/subjects')
              }}
              className="h-11 flex-row items-center justify-center gap-1.5 rounded-full border border-border px-4 active:bg-muted"
            >
              <Icon as={Tag} size={18} />
              <Text variant="label">{t('subjects.manage')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Sheet>
  )
}

function Row({
  label,
  swatch,
  selected,
  onPress,
}: {
  label: string
  swatch?: string
  selected: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        'h-12 flex-row items-center gap-3 rounded-full px-4 active:bg-muted',
        selected ? 'bg-secondary' : 'bg-transparent',
      )}
    >
      <View className={cn('size-4 rounded-full', swatch ?? 'bg-violet')} />
      <Text numberOfLines={1} className="flex-1">
        {label}
      </Text>
      {selected && <Icon as={Check} size={18} strokeWidth={3} color="star" />}
    </Pressable>
  )
}
