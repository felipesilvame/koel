<template>
  <div class="grid grid-cols-2 grid-rows-[auto_1fr_auto] gap-4">
    <FormRow>
      <template #label>{{ t('playlists.fields.name') }}</template>
      <TextInput
        v-model="name"
        v-koel-focus
        name="name"
        :placeholder="t('playlists.fields.name_placeholder')"
        required
      />
    </FormRow>
    <FormRow>
      <template #label>{{ t('playlists.fields.folder') }}</template>
      <FolderSelect v-model:folder-id="folderId" v-model:folder-name="folderName" />
    </FormRow>
    <FormRow class="description col-span-2">
      <template #label>{{ t('common.description') }}</template>
      <TextArea
        v-model="description"
        class="grow shrink-0 h-28"
        name="description"
        :placeholder="t('playlists.fields.description_placeholder')"
      />
    </FormRow>
    <ArtworkField v-model="cover">{{ t('playlists.fields.cover') }}</ArtworkField>
  </div>
</template>

<script lang="ts" setup>
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FolderSelect from '@/components/ui/form/FolderSelect.vue'
import TextArea from '@/components/ui/form/TextArea.vue'
import ArtworkField from '@/components/ui/form/ArtworkField.vue'
import { t } from '@/i18n'

const name = defineModel<Playlist['name']>('name', { required: true })
const folderId = defineModel<PlaylistFolder['id'] | null | undefined>('folderId', { required: true })
const folderName = defineModel<string | null | undefined>('folderName', { required: true })
const description = defineModel<Playlist['description']>('description', { required: true })
const cover = defineModel<string | null | undefined>('cover', { required: true })
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
.description :deep(label) {
  @apply flex-1 flex flex-col;
}
</style>
