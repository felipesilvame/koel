import { t } from '@/i18n'
import { Action, Filter } from '@/config/hooks'
import { addAction, addFilter } from '@/hooks'
import { commonStore } from '@/stores/commonStore'
import { defineAsyncComponent } from '@/utils/helpers'
import { audioFeaturesChannel } from '@/audio-features/services/audioFeaturesChannel'

import type { broadcastSubscriber } from '@/services/broadcastSubscriber'
import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

import AudioFeaturesTabIcon from '@/audio-features/components/AudioFeaturesTabIcon.vue'

const AudioFeaturesPanel = defineAsyncComponent(() => import('@/audio-features/components/AudioFeaturesPanel.vue'))

const makeTab = (): SideSheetExtraTab => ({
  name: 'AudioFeatures',
  label: t('features.audio_features.title'),
  icon: AudioFeaturesTabIcon,
  panel: AudioFeaturesPanel,
  needsPlayingSong: true,
})

export const registerAudioFeatures = () => {
  addFilter<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, tabs =>
    commonStore.state.uses_audio_features ? [...tabs, makeTab()] : tabs,
  )

  addAction(Action.BROADCASTS_SUBSCRIBED, (echo: NonNullable<typeof broadcastSubscriber.echo>) => {
    if (commonStore.state.uses_audio_features) {
      audioFeaturesChannel.listen(echo)
    }
  })
}
