<template>
  <form class="flex flex-col gap-4" name="jam-settings" @submit.prevent="handleSubmit">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">{{ t('features.jam.settings.title') }}</h3>

    <FormRow>
      <template #label>{{ t('features.jam.settings.name') }}</template>
      <TextInput v-model="data.name" maxlength="191" name="name" required />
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
      <Btn :disabled="loading" size="small" type="submit">{{ t('common.actions.save') }}</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useForm } from '@/composables/useForm'
import { jamSession } from '@/jam/services/jamSession'
import type { JamSession, JamSessionSettings } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import CheckBox from '@/components/ui/form/CheckBox.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const props = defineProps<{ session: JamSession }>()

const { data, loading, handleSubmit } = useForm<Required<JamSessionSettings>>({
  initialValues: {
    name: props.session.name,
    allow_guest_queue: props.session.allow_guest_queue,
    allow_guest_control: props.session.allow_guest_control,
    allow_anonymous_guests: props.session.allow_anonymous_guests,
  },
  validator: ({ name }) => Boolean(name.trim()),
  toast: {
    loading: () => t('common.saving'),
    success: () => t('features.jam.settings.saved'),
  },
  onSubmit: async settings => await jamSession.updateSettings({ ...settings, name: settings.name.trim() }),
})
</script>
