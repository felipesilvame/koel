<template>
  <form name="create-playlist" class="md:w-[480px] w-full" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>
        {{ t('playlists.new') }}
        <span v-if="playables.length" data-testid="from-playables">{{ fromPlayables }}</span>
      </h1>
    </header>

    <main class="flex flex-col">
      <PlaylistDetailsFields
        class="flex-1"
        v-model:name="data.name"
        v-model:folder-id="data.folder_id"
        v-model:folder-name="data.folder_name"
        v-model:description="data.description"
        v-model:cover="data.cover"
      />
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import type { CreatePlaylistData } from '@/stores/playlistStore'
import { playlistStore } from '@/stores/playlistStore'
import { getPlayableCollectionContentType } from '@/utils/typeGuards'
import { useRouter } from '@/composables/useRouter'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import PlaylistDetailsFields from '@/components/playlist/PlaylistDetailsFields.vue'

const props = withDefaults(defineProps<{ playables?: Playable[]; folder?: PlaylistFolder | null }>(), {
  playables: () => [],
})

const emit = defineEmits<{ (e: 'close'): void }>()

const { playables, folder: targetFolder } = props

const { go, url } = useRouter()

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<CreatePlaylistData>({
  initialValues: {
    name: '',
    description: '',
    folder_id: targetFolder?.id ?? null,
    folder_name: null,
    cover: null,
  },
  toast: {
    loading: t('playlists.creating'),
    success: (playlist: Playlist) => t('playlists.created', { name: playlist.name }),
  },
  onSubmit: async data => await playlistStore.store(data, playables),
  onSuccess: (playlist: Playlist) => {
    close()
    go(url('playlists.show', { id: playlist.id }))
  },
  onClose: close,
})

const fromPlayables = computed(() => {
  switch (getPlayableCollectionContentType(playables)) {
    case 'songs':
      return tc('playlists.from_songs', playables.length)
    case 'episodes':
      return tc('playlists.from_episodes', playables.length)
    default:
      return tc('playlists.from_items', playables.length)
  }
})
</script>
