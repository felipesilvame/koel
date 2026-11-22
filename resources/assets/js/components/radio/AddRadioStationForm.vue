<template>
  <form
    name="add-radio-station"
    class="md:w-[420px] min-w-full"
    @submit.prevent="handleSubmit"
    @keydown.esc="maybeClose"
  >
    <header>
      <h1>{{ t('library.radio.new') }}</h1>
    </header>

    <main class="flex flex-col gap-5">
      <FormRow>
        <template #label>{{ t('library.columns.name') }}</template>
        <TextInput
          v-model="data.name"
          v-koel-focus
          name="name"
          :placeholder="t('library.radio.name_placeholder')"
          required
        />
      </FormRow>
      <FormRow>
        <template #label>{{ t('library.radio.url') }}</template>
        <TextInput
          v-model="data.url"
          type="url"
          name="url"
          :placeholder="t('library.radio.url_placeholder')"
          required
        />
      </FormRow>
      <FormRow>
        <template #label>{{ t('library.radio.homepage_url') }}</template>
        <TextInput
          v-model="data.homepage_url"
          type="url"
          name="homepage_url"
          :placeholder="t('library.radio.homepage_placeholder')"
        />
      </FormRow>
      <FormRow class="description flex-1">
        <template #label>{{ t('common.description') }}</template>
        <TextArea
          v-model="data.description"
          name="description"
          class="grow shrink-0 h-28"
          :placeholder="t('library.radio.description_placeholder')"
        />
      </FormRow>
      <ArtworkField v-model="data.logo">{{ t('library.radio.logo_field') }}</ArtworkField>
      <FormRow>
        <label>
          <CheckBox v-model="data.is_public" name="is_public" />
          <span class="ml-2">{{ t('library.radio.public') }}</span>
        </label>
      </FormRow>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import type { RadioStationData } from '@/stores/radioStationStore'
import { radioStationStore } from '@/stores/radioStationStore'
import { useForm } from '@/composables/useForm'

import TextInput from '@/components/ui/form/TextInput.vue'
import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextArea from '@/components/ui/form/TextArea.vue'
import CheckBox from '@/components/ui/form/CheckBox.vue'
import ArtworkField from '@/components/ui/form/ArtworkField.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<RadioStationData>({
  initialValues: {
    name: '',
    logo: null,
    url: '',
    homepage_url: null,
    description: '',
    is_public: false,
  },
  toast: {
    loading: t('library.radio.adding'),
    success: (station: RadioStation) => t('library.radio.added', { name: station.name }),
  },
  onSubmit: async data => await radioStationStore.store(data),
  onSuccess: close,
  onClose: close,
})
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
.description :deep(label) {
  @apply flex-1 flex flex-col;
}
</style>
