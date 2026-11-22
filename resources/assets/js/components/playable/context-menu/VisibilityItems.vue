<template>
  <template v-if="visibilityActions.length">
    <Separator />
    <MenuItem v-for="{ label, handler } in visibilityActions" :key="label" @click="handler">
      {{ label }}
    </MenuItem>
  </template>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import { getPlayableCollectionContentType } from '@/utils/typeGuards'
import { playableStore } from '@/stores/playableStore'
import { useContextMenu } from '@/composables/useContextMenu'
import { useKoelPlus } from '@/composables/useKoelPlus'
import { getHttpErrorMessage } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { usePolicies } from '@/composables/usePolicies'

const props = defineProps<{ playables: Playable[] }>()

const { MenuItem, Separator, trigger } = useContextMenu()
const { toastPromise } = useMessageToaster()
const { currentUserCan } = usePolicies()
const { isPlus } = useKoelPlus()

const songs = computed(() => props.playables as Song[])
const onlySongs = computed(() => getPlayableCollectionContentType(props.playables) === 'songs')

const makePublic = () =>
  trigger(() =>
    toastPromise(playableStore.publicizeSongs(songs.value), {
      loading: t('library.visibility.unmarking'),
      success: tc('library.visibility.unmarked', songs.value.length),
      error: getHttpErrorMessage,
    }),
  )

const makePrivate = () =>
  trigger(() =>
    toastPromise(playableStore.privatizeSongs(songs.value), {
      loading: t('library.visibility.marking'),
      success: tc('library.visibility.marked', songs.value.length),
      warning: privatizedIds => {
        if (!privatizedIds.length) {
          return t('library.visibility.none_private')
        }

        if (privatizedIds.length < songs.value.length) {
          return t('library.visibility.some_private')
        }
      },
      error: getHttpErrorMessage,
    }),
  )

const visibilityActions = computed(() => {
  if (!onlySongs.value || !currentUserCan.editSong(songs.value) || !isPlus.value) {
    return []
  }

  const visibilities = Array.from(new Set(songs.value.map(song => (song.is_public ? 'public' : 'private'))))

  if (visibilities.length === 2) {
    return [
      { label: t('library.visibility.unmark_private'), handler: makePublic },
      { label: t('library.visibility.mark_private'), handler: makePrivate },
    ]
  }

  return visibilities[0] === 'public'
    ? [{ label: t('library.visibility.mark_private'), handler: makePrivate }]
    : [{ label: t('library.visibility.unmark_private'), handler: makePublic }]
})
</script>
