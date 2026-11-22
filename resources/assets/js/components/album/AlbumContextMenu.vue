<template>
  <ul>
    <MenuItem @click="play">{{ t('common.actions.play_all') }}</MenuItem>
    <MenuItem @click="shuffle">{{ t('common.actions.shuffle_all') }}</MenuItem>
    <MenuItem>
      {{ t('common.actions.add_to_queue') }}
      <template #subMenuItems>
        <MenuItem v-if="currentSong" @click="queueAfterCurrent">{{ t('library.add_to.after_current') }}</MenuItem>
        <MenuItem @click="queueToBottom">{{ t('library.add_to.bottom_of_queue') }}</MenuItem>
      </template>
    </MenuItem>
    <Separator />
    <MenuItem v-if="!isOnAlbumScreen" @click="viewDetails">{{ t('common.actions.view_details') }}</MenuItem>
    <MenuItem v-if="hasStandardArtist">
      {{ t('common.actions.go_to') }}
      <template #subMenuItems>
        <MenuItem :title="album.artist_name" @click="viewArtist">
          <template #icon>
            <MicVocalIcon :size="16" class="inline-block" />
          </template>
          {{ album.artist_name }}
        </MenuItem>
      </template>
    </MenuItem>
    <Separator v-if="!isOnAlbumScreen || hasStandardArtist" />
    <MenuItem @click="toggleFavorite">{{
      album.favorite ? t('common.actions.unfavorite') : t('common.actions.favorite')
    }}</MenuItem>
    <ContextMenuRatingItem :rateable="album" />
    <template v-if="allowEdit">
      <MenuItem @click="edit">{{ t('common.actions.edit_ellipsis') }}</MenuItem>
    </template>
    <Separator />
    <template v-if="isStandardAlbum && allowDownload">
      <MenuItem @click="download">{{ t('common.actions.download') }}</MenuItem>
    </template>
    <ContextMenuOfflineItem :playables="albumSongs" :collection-name="album.name" />
    <template v-if="allowEmbedding">
      <Separator />
      <MenuItem @click="showEmbedModal">{{ t('common.actions.embed') }}</MenuItem>
    </template>
    <ContextMenuMusicBrainzItem entity-type="release" :mbid="album.mbid" />
  </ul>
</template>

<script lang="ts" setup>
import { MicVocalIcon } from 'lucide-vue-next'
import { computed, onMounted, ref, toRef, toRefs } from 'vue'
import { t } from '@/i18n'
import { albumStore } from '@/stores/albumStore'
import { artistStore } from '@/stores/artistStore'
import { commonStore } from '@/stores/commonStore'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { useDownload } from '@/composables/useDownload'
import { defineAsyncComponent } from '@/utils/helpers'
import { useContextMenu } from '@/composables/useContextMenu'
import { useModal } from '@/composables/useModal'
import { usePolicies } from '@/composables/usePolicies'
import { useRouter } from '@/composables/useRouter'
import { usePlayCollection } from '@/composables/usePlayCollection'
import { useMessageToaster } from '@/composables/useMessageToaster'

import ContextMenuRatingItem from '@/components/ui/context-menu/ContextMenuRatingItem.vue'
import ContextMenuMusicBrainzItem from '@/components/ui/context-menu/ContextMenuMusicBrainzItem.vue'
import ContextMenuOfflineItem from '@/components/ui/context-menu/ContextMenuOfflineItem.vue'

const props = defineProps<{ album: Album }>()
const { album } = toRefs(props)

const EditAlbumForm = defineAsyncComponent(() => import('@/components/album/EditAlbumForm.vue'))
const CreateEmbedForm = defineAsyncComponent(() => import('@/components/embed/CreateEmbedForm.vue'))

const { getRouteParam, go, isCurrentScreen, url } = useRouter()
const { MenuItem, Separator, trigger } = useContextMenu()
const { openModal } = useModal()
const { currentUserCan } = usePolicies()

const allowDownload = toRef(commonStore.state, 'allows_download')
const allowEmbedding = computed(() => commonStore.state.allows_embedding && currentUserCan.createEmbeds())
const allowEdit = computed(() => currentUserCan.editAlbum(album.value))

const isStandardAlbum = computed(() => !albumStore.isUnknown(album.value))
const hasStandardArtist = computed(() => artistStore.isStandard(album.value.artist_name))
const isOnAlbumScreen = computed(() => isCurrentScreen('Album') && getRouteParam('id') === album.value.id)

const viewDetails = () => trigger(() => go(url('albums.show', { id: album.value.id })))
const viewArtist = () => trigger(() => go(url('artists.show', { id: album.value.artist_id })))

const { playCollection } = usePlayCollection()
const { toastSuccess, toastWarning } = useMessageToaster()

const playSongs = (shuffle: boolean) =>
  trigger(() =>
    playCollection(() => playableStore.fetchSongsForAlbum(album.value), {
      shuffle,
      emptyMessage: t('library.albums.empty'),
    }),
  )

const play = () => playSongs(false)
const shuffle = () => playSongs(true)

const addAlbumToQueue = (addSongs: (songs: Playable[]) => void) =>
  trigger(async () => {
    const songs = await playableStore.fetchSongsForAlbum(album.value)

    if (!songs.length) {
      toastWarning(t('library.albums.empty'))
      return
    }

    addSongs(songs)
    toastSuccess(t('library.albums.queued'))
  })

const queueAfterCurrent = () => addAlbumToQueue(songs => queueStore.queueAfterCurrent(songs))
const queueToBottom = () => addAlbumToQueue(songs => queueStore.queue(songs))
const currentSong = computed(() => queueStore.current)

const edit = () => trigger(() => openModal<'EDIT_ALBUM_FORM'>(EditAlbumForm, { album: album.value }))
const toggleFavorite = () => trigger(() => albumStore.toggleFavorite(album.value))
const { fromAlbum } = useDownload()
const download = () => trigger(() => fromAlbum(album.value))
const showEmbedModal = () => trigger(() => openModal<'CREATE_EMBED_FORM'>(CreateEmbedForm, { embeddable: album.value }))

const albumSongs = ref<Playable[]>([])

onMounted(async () => {
  albumSongs.value = await playableStore.fetchSongsForAlbum(album.value)
})
</script>
