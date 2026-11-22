<template>
  <form class="flex flex-col gap-4" name="start-jam" @submit.prevent="handleSubmit">
    <h2 class="text-xl text-k-fg">{{ t('features.jam.create.title') }}</h2>
    <p class="text-k-fg-70">{{ t('features.jam.create.intro') }}</p>

    <FormRow>
      <template #label>{{ t('features.jam.settings.name') }}</template>
      <TextInput v-model="data.name" maxlength="191" name="name" :placeholder="t('features.jam.create.optional')" />
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_guest_queue" name="allow_guest_queue" />
        <span>{{ t('features.jam.settings.allow_guest_queue') }}</span>
      </label>
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_guest_control" name="allow_guest_control" />
        <span>{{ t('features.jam.settings.allow_guest_control') }}</span>
      </label>
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_anonymous_guests" name="allow_anonymous_guests" />
        <span>{{ t('features.jam.settings.allow_anonymous_guests') }}</span>
      </label>
    </FormRow>

    <div>
      <Btn :disabled="loading" type="submit">{{ t('features.jam.create.submit') }}</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useForm } from '@/composables/useForm'
import { jamSession } from '@/jam/services/jamSession'
import type { JamSessionSettings } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import CheckBox from '@/components/ui/form/CheckBox.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const { data, loading, handleSubmit } = useForm<Required<JamSessionSettings>>({
  initialValues: {
    name: '',
    allow_guest_queue: true,
    allow_guest_control: false,
    allow_anonymous_guests: true,
  },
  toast: {
    loading: () => t('features.jam.create.starting'),
    success: () => t('features.jam.create.started'),
  },
  onSubmit: async settings => await jamSession.start({ ...settings, name: settings.name.trim() || undefined }),
})
</script>
