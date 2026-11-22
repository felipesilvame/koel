<template>
  <li :class="{ playing: playingInJam }" class="flex items-center gap-4 py-2">
    <span class="w-6 text-right text-k-fg-50 tabular-nums">{{ position }}</span>
    <img :src="cover" alt="" class="size-10 rounded-sm object-cover shrink-0" loading="lazy" />

    <span class="flex-1 overflow-hidden">
      <span class="title block overflow-hidden text-ellipsis whitespace-nowrap">{{ playable.title }}</span>
      <span class="block overflow-hidden text-ellipsis whitespace-nowrap text-sm text-k-fg-70">{{ byline }}</span>
    </span>

    <span v-if="playingInJam" class="text-sm text-k-highlight">{{ t('features.jam.guest.now_playing') }}</span>
    <span class="text-sm text-k-fg-50 tabular-nums">{{ duration }}</span>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { secondsToHis } from '@/utils/formatters'
import { isSong } from '@/utils/typeGuards'
import { useBranding } from '@/composables/useBranding'

const props = defineProps<{ playable: Playable; position: number; playingInJam: boolean }>()

const { cover: defaultCover } = useBranding()

const cover = computed(() => {
  if (isSong(props.playable)) {
    return props.playable.album_small_cover || props.playable.album_cover || defaultCover
  }

  return props.playable.episode_image || defaultCover
})

const byline = computed(() =>
  isSong(props.playable)
    ? `${props.playable.artist_name} · ${props.playable.album_name}`
    : props.playable.podcast_title,
)

const duration = computed(() => secondsToHis(props.playable.length))
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.playing .title {
  @apply text-k-highlight;
}
</style>
