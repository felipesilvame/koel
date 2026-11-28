<template>
  <p v-if="parts.length" class="flex items-center min-w-0 overflow-hidden whitespace-nowrap">
    <template v-for="(part, index) in parts" :key="index">
      <span v-if="index" aria-hidden="true" class="shrink-0 mx-1.5">•</span>
      <a v-if="part.href && !listenOnly" :href="part.href" class="min-w-0 truncate hover:text-k-fg hover:underline">{{
        part.text
      }}</a>
      <span v-else :class="{ 'shrink-0': part.short }" class="min-w-0 truncate">{{ part.text }}</span>
    </template>
  </p>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { requireInjection } from '@/utils/helpers'
import { isEpisode, isSong } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'
import { useRouter } from '@/composables/useRouter'
import { radioStationStore } from '@/stores/radioStationStore'

interface BylinePart {
  text: string
  href?: string
  short?: boolean
}

defineProps<{ listenOnly?: boolean }>()

const streamable = requireInjection(CurrentStreamableKey, ref())
const nowPlaying = radioStationStore.nowPlaying

const { url } = useRouter()

const songParts = (song: Song): BylinePart[] => [
  { text: song.artist_name, href: url('artists.show', { id: song.artist_id }) },
  { text: song.album_name, href: url('albums.show', { id: song.album_id }) },
  { text: song.year ? String(song.year) : '', short: true },
]

const episodeParts = (episode: Episode): BylinePart[] => [
  { text: episode.podcast_title, href: url('podcasts.show', { id: episode.podcast_id }) },
  { text: episode.podcast_author },
]

const stationParts = (station: RadioStation): BylinePart[] => [{ text: nowPlaying.value || station.description }]

const parts = computed(() => {
  const current = streamable.value

  if (!current) {
    return []
  }

  let allParts: BylinePart[]

  if (isSong(current)) {
    allParts = songParts(current)
  } else if (isEpisode(current)) {
    allParts = episodeParts(current)
  } else {
    allParts = stationParts(current)
  }

  return allParts.filter(({ text }) => text)
})
</script>
