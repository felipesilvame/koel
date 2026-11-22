<template>
  <form name="add-podcast" class="md:w-[420px] min-w-full" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('library.podcasts.new') }}</h1>
    </header>

    <main>
      <FormRow>
        <template #label>{{ t('library.podcasts.url') }}</template>
        <TextInput
          v-model="data.url"
          v-koel-focus
          :disabled="loading"
          name="url"
          :placeholder="t('library.podcasts.url_placeholder')"
          required
          type="url"
        />
        <template #help>{{ t('library.podcasts.url_help') }}</template>
      </FormRow>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" :disabled="loading" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { podcastStore } from '@/stores/podcastStore'
import { useForm } from '@/composables/useForm'

import TextInput from '@/components/ui/form/TextInput.vue'
import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const close = () => emit('close')

const { loading, handleSubmit, data, maybeClose } = useForm<Pick<Podcast, 'url'>>({
  initialValues: {
    url: '',
  },
  toast: {
    loading: t('library.podcasts.adding'),
    success: (podcast: Podcast) => t('library.podcasts.added', { title: podcast.title }),
  },
  onSubmit: async ({ url }) => await podcastStore.store(url),
  onSuccess: close,
  onError: error =>
    useErrorHandler('dialog').handleHttpError(error, {
      409: t('library.podcasts.already_subscribed'),
    }),
  onClose: close,
})
</script>
