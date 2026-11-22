<template>
  <div class="add-to w-full max-w-[256px] min-w-[200px] p-3 space-y-3" data-testid="add-to-menu" tabindex="0">
    <section class="existing-playlists">
      <p class="mb-2 text-[0.9rem]">{{ tc('library.add_to.title', playables.length) }}</p>

      <ul class="scroll-mask-y relative max-h-48 overflow-y-scroll space-y-1.5">
        <template v-if="config.queue">
          <template v-if="queue.length">
            <li
              v-if="currentPlayable"
              class="queue-after-current"
              data-testid="queue-after-current"
              role="button"
              tabindex="0"
              @click="queueAfterCurrent"
              @keydown.enter.space.prevent="queueAfterCurrent"
            >
              {{ t('library.add_to.after_current') }}
            </li>
            <li
              class="bottom-queue"
              data-testid="queue-bottom"
              role="button"
              tabindex="0"
              @click="queueToBottom"
              @keydown.enter.space.prevent="queueToBottom"
            >
              {{ t('library.add_to.bottom_of_queue') }}
            </li>
            <li
              class="top-queue"
              data-testid="queue-top"
              role="button"
              tabindex="0"
              @click="queueToTop"
              @keydown.enter.space.prevent="queueToTop"
            >
              {{ t('library.add_to.top_of_queue') }}
            </li>
          </template>
          <li
            v-else
            data-testid="queue"
            role="button"
            tabindex="0"
            @click="queueToBottom"
            @keydown.enter.space.prevent="queueToBottom"
          >
            {{ t('library.add_to.queue') }}
          </li>
        </template>

        <li
          v-if="config.favorites"
          class="favorites"
          data-testid="add-to-favorites"
          role="button"
          tabindex="0"
          @click="addToFavorites"
          @keydown.enter.space.prevent="addToFavorites"
        >
          {{ t('library.add_to.favorites') }}
        </li>

        <li
          v-for="playlist in playlists"
          :key="playlist.id"
          class="playlist"
          data-testid="add-to-playlist"
          role="button"
          tabindex="0"
          @click="addToExistingPlaylist(playlist)"
          @keydown.enter.space.prevent="addToExistingPlaylist(playlist)"
        >
          {{ playlist.name }}
        </li>
      </ul>
    </section>

    <Btn variant="ghost" class="w-full! border! border-solid! border-white/20!" @click.prevent="addToNewPlaylist">
      {{ t('library.add_to.new_playlist') }}
    </Btn>
  </div>
</template>

<script lang="ts" setup>
import { computed, toRef, toRefs, watch } from 'vue'
import { t, tc } from '@/i18n'
import { playlistStore } from '@/stores/playlistStore'
import { queueStore } from '@/stores/queueStore'
import { usePlayableMenuMethods } from '@/composables/usePlayableMenuMethods'

import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ playables: Playable[]; config: AddToMenuConfig }>()
const emit = defineEmits<{ (e: 'closing'): void }>()

const { playables, config } = toRefs(props)

const queue = toRef(queueStore.state, 'playables')
const currentPlayable = computed(() => queueStore.current)

const allPlaylists = toRef(playlistStore.state, 'playlists')
const playlists = computed(() => allPlaylists.value.filter(({ is_smart }) => !is_smart))

const close = () => emit('closing')

const { queueAfterCurrent, queueToBottom, queueToTop, addToFavorites, addToExistingPlaylist, addToNewPlaylist } =
  usePlayableMenuMethods(playables, close)

watch(playables, () => playables.value.length || close())
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
li {
  @apply h-9 leading-9 py-0 px-3 truncate rounded-sm bg-k-fg-5 cursor-pointer
  hover:bg-k-highlight hover:text-k-highlight-fg;
}
</style>
