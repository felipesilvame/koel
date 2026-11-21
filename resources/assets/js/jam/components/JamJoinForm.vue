<template>
  <form class="flex flex-col gap-4" name="join-jam" @submit.prevent="handleSubmit">
    <h2 class="text-xl text-k-fg">Join a Jam</h2>
    <p class="text-k-fg-70">Got a code from a friend? Enter it to listen along.</p>

    <FormRow>
      <template #label>Code</template>
      <TextInput
        v-model="data.code"
        :pattern="JAM_CODE_PATTERN"
        autocomplete="off"
        class="uppercase tracking-[0.3em]"
        maxlength="6"
        name="code"
        placeholder="ABC234"
        required
      />
    </FormRow>

    <div>
      <Btn :disabled="loading" type="submit">Join</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { useForm } from '@/composables/useForm'
import { jamSession } from '@/jam/services/jamSession'
import { JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'

import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const props = withDefaults(defineProps<{ code?: string }>(), { code: '' })

const { data, loading, handleSubmit } = useForm<{ code: string }>({
  initialValues: {
    code: props.code.toUpperCase(),
  },
  toast: {
    loading: 'Joining the Jam…',
    success: 'You joined the Jam.',
  },
  onSubmit: async ({ code }) => await jamSession.join(code.trim().toUpperCase()),
})
</script>
