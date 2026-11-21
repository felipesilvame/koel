<template>
  <form class="flex flex-col gap-4" name="jam-settings" @submit.prevent="handleSubmit">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">Settings</h3>

    <FormRow>
      <template #label>Name</template>
      <TextInput v-model="data.name" maxlength="191" name="name" required />
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_guest_queue" name="allow_guest_queue" />
        <span>Guests can add songs to the queue</span>
      </label>
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_guest_control" name="allow_guest_control" />
        <span>Guests can control playback too</span>
      </label>
    </FormRow>

    <FormRow>
      <label class="flex items-center gap-2">
        <CheckBox v-model="data.allow_anonymous_guests" name="allow_anonymous_guests" />
        <span>People without an account can listen with the code</span>
      </label>
    </FormRow>

    <div>
      <Btn :disabled="loading" size="small" type="submit">Save</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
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
    loading: 'Saving…',
    success: 'Jam settings saved.',
  },
  onSubmit: async settings => await jamSession.updateSettings({ ...settings, name: settings.name.trim() }),
})
</script>
