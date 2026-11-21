<template>
  <form class="flex flex-col gap-4" name="start-jam" @submit.prevent="handleSubmit">
    <h2 class="text-xl text-k-fg">Start a Jam</h2>
    <p class="text-k-fg-70">Listen together in sync. Whatever you're playing now carries on in the Jam.</p>

    <FormRow>
      <template #label>Name</template>
      <TextInput v-model="data.name" maxlength="191" name="name" placeholder="Optional" />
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
      <Btn :disabled="loading" type="submit">Start</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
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
    loading: 'Starting the Jam…',
    success: 'Your Jam is on. Share the code to invite people.',
  },
  onSubmit: async settings => await jamSession.start({ ...settings, name: settings.name.trim() || undefined }),
})
</script>
