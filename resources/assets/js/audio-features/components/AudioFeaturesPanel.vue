<template>
  <section class="flex flex-col gap-6 px-6 py-8">
    <h2 class="text-2xl text-k-fg">{{ t('features.audio_features.title') }}</h2>

    <AnalyzingIndicator v-if="analyzing" />
    <p v-else-if="status === 'failed'" class="text-k-fg-70">{{ t('features.audio_features.failed') }}</p>

    <template v-if="features">
      <AudioFeaturesSummary :features />
      <AudioFeaturesMeters :features />
      <AudioFeaturesSource :features />
    </template>
    <p v-else-if="!status && !loading" class="text-k-fg-70">{{ t('features.audio_features.none') }}</p>

    <footer v-if="song && isAdmin">
      <AnalyzeButton :disabled="analyzing" :song />
    </footer>
  </section>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { useAuthorization } from '@/composables/useAuthorization'
import { CurrentStreamableKey } from '@/config/symbols'
import { requireInjection } from '@/utils/helpers'
import { isSong } from '@/utils/typeGuards'
import { useSongAudioFeatures } from '@/audio-features/composables/useSongAudioFeatures'

import AnalyzeButton from '@/audio-features/components/AnalyzeButton.vue'
import AnalyzingIndicator from '@/audio-features/components/AnalyzingIndicator.vue'
import AudioFeaturesMeters from '@/audio-features/components/AudioFeaturesMeters.vue'
import AudioFeaturesSource from '@/audio-features/components/AudioFeaturesSource.vue'
import AudioFeaturesSummary from '@/audio-features/components/AudioFeaturesSummary.vue'

const { currentUser } = useAuthorization()
const streamable = requireInjection(CurrentStreamableKey, ref(undefined))

const song = computed(() => (streamable.value && isSong(streamable.value) ? streamable.value : undefined))
const isAdmin = computed(() => currentUser.value.role === 'admin')

const { features, status, analyzing, loading } = useSongAudioFeatures(song)
</script>
