<template>
  <div class="flex flex-1 md:flex-none items-center gap-3 md:w-[420px] px-6 overflow-hidden">
    <template v-if="streamable">
      <img :src="cover" alt="" class="size-12 shrink-0 rounded-md object-cover" />
      <div class="overflow-hidden">
        <p class="text-k-fg overflow-hidden text-ellipsis whitespace-nowrap" data-testid="now-playing-title">
          {{ title }}
        </p>
        <p class="text-sm text-k-fg-70 overflow-hidden text-ellipsis whitespace-nowrap">{{ byline }}</p>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { isRadioStation, isSong } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'
import { radioStationStore } from '@/stores/radioStationStore'
import { useBranding } from '@/composables/useBranding'

const streamable = requireInjection(CurrentStreamableKey, ref())

const { cover: defaultCover } = useBranding()

const cover = computed(() => {
  const current = streamable.value

  if (!current) {
    return defaultCover
  }

  if (isRadioStation(current)) {
    return current.logo || defaultCover
  }

  return (isSong(current) ? current.album_cover : current.episode_image) || defaultCover
})

const title = computed(() => {
  const current = streamable.value

  if (!current) {
    return ''
  }

  return isRadioStation(current) ? current.name : current.title
})

const byline = computed(() => {
  const current = streamable.value

  if (!current) {
    return ''
  }

  if (isRadioStation(current)) {
    return radioStationStore.nowPlaying.value ?? t('features.jam.guest.radio')
  }

  return isSong(current) ? current.artist_name : current.podcast_title
})
</script>
