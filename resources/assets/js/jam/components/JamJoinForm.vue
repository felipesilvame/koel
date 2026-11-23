<template>
  <form class="flex flex-col gap-4" name="join-jam" @submit.prevent="handleSubmit">
    <h2 class="text-xl text-k-fg">{{ t('features.jam.join.title') }}</h2>
    <p class="text-k-fg-70">{{ t('features.jam.join.intro') }}</p>

    <FormRow>
      <template #label>{{ t('features.jam.join.code') }}</template>
      <TextInput
        v-model="data.code"
        :maxlength="STATIC_JAM_CODE_MAX_LENGTH"
        :pattern="STATIC_JAM_CODE_PATTERN"
        autocomplete="off"
        class="uppercase tracking-[0.3em]"
        name="code"
        placeholder="ABC234"
        required
      />
    </FormRow>

    <div>
      <Btn :disabled="loading" type="submit">{{ t('features.jam.join.submit') }}</Btn>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useForm } from '@/composables/useForm'
import { jamSession } from '@/jam/services/jamSession'
import { STATIC_JAM_CODE_MAX_LENGTH, STATIC_JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'

import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const props = withDefaults(defineProps<{ code?: string }>(), { code: '' })

const { data, loading, handleSubmit } = useForm<{ code: string }>({
  initialValues: {
    code: props.code.toUpperCase(),
  },
  toast: {
    loading: () => t('features.jam.join.joining'),
    success: () => t('features.jam.join.joined'),
  },
  onSubmit: async ({ code }) => await jamSession.join(code.trim().toUpperCase()),
})
</script>
