import { useTranslation } from 'react-i18next'
import { ScrollView, View } from 'react-native'

import { NightHeader } from '@/components/night/drawer'
import { Card, Divider } from '@/components/ui'
import {
  AboutSection,
  AppearanceSection,
  GeneralSection,
  LanguageItem,
  PrivacyItem,
  RemindersItem,
  TimerSettingsSection,
} from '@/features/settings'

export default function SettingsScreen() {
  const { t } = useTranslation()
  return (
    <View className="flex-1 bg-background">
      <NightHeader title={t('tabs.settings')} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-10 pt-2">
        <TimerSettingsSection />
        <GeneralSection />
        <AppearanceSection />
        <Card>
          <LanguageItem />
          <Divider className="ml-12" />
          <RemindersItem />
          <PrivacyItem />
        </Card>
        <AboutSection />
      </ScrollView>
    </View>
  )
}
