<template>
  <div class="space-y-4">
    <FormRow v-for="row in rows" :key="row.id">
      <component :is="row.component" v-bind="row.props" />
    </FormRow>
  </div>
</template>

<script lang="ts" setup>
import isMobile from 'ismobilejs'
import type { Component } from 'vue'
import { computed, toRef } from 'vue'
import { t } from '@/i18n'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { commonStore } from '@/stores/commonStore'
import { useAuthorization } from '@/composables/useAuthorization'
import { useKoelPlus } from '@/composables/useKoelPlus'
import { usePolicies } from '@/composables/usePolicies'
import { canUploadFromThisDevice } from '@/utils/uploadAccess'

import FormRow from '@/components/ui/form/FormRow.vue'
import PreferenceToggleRow from '@/components/profile-preferences/PreferenceToggleRow.vue'
import TranscodingPreferenceRow from '@/components/profile-preferences/TranscodingPreferenceRow.vue'
import CrossfadePreferenceRow from '@/components/profile-preferences/CrossfadePreferenceRow.vue'

export interface PreferenceRow {
  id: string
  component: Component
  props?: Record<string, unknown>
}

const onMobile = isMobile.any
const { isPlus } = useKoelPlus()
const { currentUser } = useAuthorization()
const { currentUserCan } = usePolicies()
const canUpload = canUploadFromThisDevice()

const isGuest = computed(() => currentUser.value.role === 'guest')
const showTranscodingOption = toRef(commonStore.state, 'supports_transcoding')

const includePublicMediaLabel = computed(() =>
  commonStore.state.uses_radio
    ? t('settings.preferences.include_public_media_with_radio')
    : t('settings.preferences.include_public_media'),
)

const continuousPlaybackLabel = computed(() => {
  const { uses_podcasts: usesPodcasts, uses_media_browser: usesMediaBrowser } = commonStore.state

  if (usesPodcasts && usesMediaBrowser) {
    return t('settings.preferences.continuous_playback_with_podcasts_and_folders')
  }

  if (usesPodcasts) {
    return t('settings.preferences.continuous_playback_with_podcasts')
  }

  if (usesMediaBrowser) {
    return t('settings.preferences.continuous_playback_with_folders')
  }

  return t('settings.preferences.continuous_playback')
})

const toggleRow = (preference: string, label: string, name?: string): PreferenceRow => ({
  id: preference,
  component: PreferenceToggleRow,
  props: { preference, label, name },
})

const rows = computed(() =>
  applyFilters<PreferenceRow[]>(Filter.PREFERENCE_ROWS, [
    ...(isPlus.value && currentUserCan.uploadSongs()
      ? [toggleRow('make_uploads_public', t('settings.preferences.make_uploads_public'))]
      : []),
    ...(canUpload ? [toggleRow('detect_duplicate_uploads', t('settings.preferences.detect_duplicate_uploads'))] : []),
    ...(isPlus.value && !isGuest.value ? [toggleRow('include_public_media', includePublicMediaLabel.value)] : []),
    toggleRow('continuous_playback', continuousPlaybackLabel.value),
    ...(onMobile
      ? [toggleRow('show_now_playing_notification', t('settings.preferences.show_now_playing_notification'), 'notify')]
      : []),
    ...(!onMobile
      ? [toggleRow('confirm_before_closing', t('settings.preferences.confirm_before_closing'), 'confirm_closing')]
      : []),
    ...(showTranscodingOption.value ? [{ id: 'transcoding', component: TranscodingPreferenceRow }] : []),
    toggleRow('stream_lossless_when_supported', t('settings.preferences.stream_lossless')),
    toggleRow('show_album_art_overlay', t('settings.preferences.show_album_art_overlay')),
    toggleRow('artist_albums_newest_first', t('settings.preferences.artist_albums_newest_first')),
    ...(isPlus.value
      ? [
          toggleRow('normalize_volume', t('settings.preferences.normalize_volume')),
          toggleRow('show_waveform', t('settings.preferences.show_waveform')),
        ]
      : []),
    { id: 'crossfade', component: CrossfadePreferenceRow },
  ]),
)
</script>
