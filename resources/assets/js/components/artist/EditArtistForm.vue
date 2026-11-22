<template>
  <form name="edit-artist" class="md:w-[560px]" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('library.artists.edit') }}</h1>
    </header>

    <main class="flex flex-col">
      <AlbumOrArtistEditTabs v-model:description="data.description">
        <FormRow>
          <template #label>{{ t('library.columns.name') }}</template>
          <TextInput
            v-model="data.name"
            v-koel-focus
            name="name"
            :placeholder="t('library.artists.name_placeholder')"
            required
          />
        </FormRow>
        <ArtworkField v-model="data.image">{{ t('library.artists.image_field') }}</ArtworkField>
      </AlbumOrArtistEditTabs>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { pick } from 'lodash-es'

import { t } from '@/i18n'
import type { ArtistUpdateData } from '@/stores/artistStore'
import { artistStore } from '@/stores/artistStore'
import { useAlbumOrArtistEditForm } from '@/composables/useAlbumOrArtistEditForm'
import { encyclopediaService } from '@/services/encyclopediaService'
import { eventBus } from '@/utils/eventBus'

import FormRow from '@/components/ui/form/FormRow.vue'
import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import ArtworkField from '@/components/ui/form/ArtworkField.vue'
import AlbumOrArtistEditTabs from '@/components/ui/album-artist/AlbumOrArtistEditTabs.vue'

const props = defineProps<{ artist: Artist }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { artist } = props

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useAlbumOrArtistEditForm<ArtistUpdateData>({
  initialValues: { ...pick(artist, 'name', 'image'), description: artist.description ?? '' },
  artworkField: 'image',
  fetchOnlineDescription: async () => (await encyclopediaService.fetchForArtist(artist))?.bio?.full ?? '',
  onSubmit: async data => await artistStore.update(artist, data),
  mergeConfirmation: t('library.artists.merge_confirmation'),
  onMerge: async data => {
    eventBus.emit('ARTIST_MERGED', artist, await artistStore.update(artist, { ...data, merge: true }))
  },
  successMessage: t('library.artists.updated'),
  onSuccess: close,
  onClose: close,
})
</script>
