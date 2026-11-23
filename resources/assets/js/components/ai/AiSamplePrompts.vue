<template>
  <div class="px-5 space-y-2 transition-opacity duration-500" :style="{ opacity }">
    <button
      v-for="example in examples"
      :key="example"
      class="flex w-full items-center gap-2 text-k-fg-40 text-lg hover:text-k-fg-80 cursor-pointer text-left"
      type="button"
      @click="emit('select', example)"
    >
      <SparkleIcon class="size-4 inline" />
      <span class="flex-1">{{ example }}</span>
    </button>
  </div>
</template>

<script lang="ts" setup>
import { SparkleIcon } from 'lucide-vue-next'
import { onBeforeUnmount, ref } from 'vue'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'
import { commonStore } from '@/stores/commonStore'

const emit = defineEmits<{ (e: 'select', prompt: string): void }>()

const allExamples: MessageKey[] = [
  'ai.samples.play_album',
  'ai.samples.play_favorites',
  'ai.samples.play_most_played',
  'ai.samples.replay_recent',
  'ai.samples.play_jazz',
  'ai.samples.heavy_metal',
  'ai.samples.about_radiohead',
  'ai.samples.whos_queen',
  'ai.samples.about_album',
  'ai.samples.smart_playlist',
  'ai.samples.stream_classical',
  'ai.samples.play_pink_floyd',
  'ai.samples.queue_jazz',
  'ai.samples.queue_thriller',
  'ai.samples.play_recently_added',
  'ai.samples.play_by_lyrics',
  'ai.samples.whats_playing',
  'ai.samples.play_similar',
  'ai.samples.favorite_song',
  'ai.samples.unfavorite_song',
  'ai.samples.favorite_album',
  'ai.samples.favorite_artist',
  'ai.samples.add_to_playlist',
  'ai.samples.remove_from_playlist',
  'ai.samples.play_playlist',
  'ai.samples.rename_playlist',
  'ai.samples.delete_playlist',
  'ai.samples.rename_album',
  'ai.samples.set_album_year',
  'ai.samples.rename_artist',
  'ai.samples.show_lyrics',
  'ai.samples.find_lyrics',
  'ai.samples.play_top_album',
  'ai.samples.play_top_artist',
  'ai.samples.play_rarely_heard',
  'ai.samples.play_never_heard',
  'ai.samples.song_count',
  'ai.samples.top_last_30_days',
  'ai.samples.top_artists_past_year',
  'ai.samples.anything_by_bjork',
  'ai.samples.albums_from_1997',
]

const podcastExamples: MessageKey[] = ['ai.samples.podcast_latest', 'ai.samples.podcast_continue']
const audioFeatureExamples: MessageKey[] = ['ai.samples.energetic_playlist']

const DURATION = 500
const COUNT = 3

const pickRandom = () =>
  [
    ...allExamples,
    ...(commonStore.state.uses_podcasts ? podcastExamples : []),
    ...(commonStore.state.uses_audio_features ? audioFeatureExamples : []),
  ]
    .sort(() => Math.random() - 0.5)
    .slice(0, COUNT)
    .map(key => t(key))

const examples = ref(pickRandom())
const opacity = ref(1)

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const shuffle = async () => {
  opacity.value = 0
  await sleep(DURATION)
  examples.value = pickRandom()
  opacity.value = 1
}

const interval = setInterval(shuffle, 8_000)
onBeforeUnmount(() => clearInterval(interval))
</script>
