<template>
  <form
    name="create-playlist-folder"
    class="md:w-[420px] min-w-full"
    @submit.prevent="handleSubmit"
    @keydown.esc="maybeClose"
  >
    <header>
      <h1>{{ t('playlists.folders.new_title') }}</h1>
    </header>

    <main>
      <FormRow>
        <TextInput
          v-model="data.name"
          v-koel-focus
          name="name"
          :placeholder="t('playlists.folders.name_placeholder')"
          required
        />
      </FormRow>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { playlistFolderStore } from '@/stores/playlistFolderStore'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FormRow from '@/components/ui/form/FormRow.vue'

const emit = defineEmits<{ (e: 'close'): void }>()
const props = withDefaults(defineProps<{ parent?: PlaylistFolder | null }>(), {
  parent: null,
})

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<Pick<PlaylistFolder, 'name'>>({
  initialValues: {
    name: '',
  },
  toast: {
    loading: t('playlists.folders.creating'),
    success: (folder: PlaylistFolder) => t('playlists.folders.created', { name: folder.name }),
  },
  onSubmit: async ({ name }) =>
    props.parent ? await playlistFolderStore.store(name, props.parent) : await playlistFolderStore.store(name),
  onSuccess: close,
  onClose: close,
})
</script>
