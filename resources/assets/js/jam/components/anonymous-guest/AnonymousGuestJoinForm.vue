<template>
  <AuthFormCard data-testid="anonymous-guest-join-form" @submit="handleSubmit">
    <slot name="header">
      <header class="text-center space-y-1">
        <h1 class="text-xl text-k-fg">{{ t('features.jam.join.title') }}</h1>
        <p class="text-k-fg-70 text-[.95rem]">{{ t('features.jam.guest.join_intro') }}</p>
      </header>
    </slot>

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

    <FormRow>
      <template #label>{{ t('features.jam.guest.your_name') }}</template>
      <TextInput
        v-model="data.name"
        v-koel-focus
        autocomplete="nickname"
        maxlength="64"
        name="name"
        :placeholder="t('features.jam.guest.name_placeholder')"
        required
      />
    </FormRow>

    <div>
      <Btn :disabled="loading" class="w-full" type="submit">{{ t('features.jam.join.submit') }}</Btn>
    </div>
  </AuthFormCard>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useForm } from '@/composables/useForm'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { STATIC_JAM_CODE_MAX_LENGTH, STATIC_JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'
import type { AnonymousGuestJoinDetails } from '@/jam/types'

import AuthFormCard from '@/components/auth/AuthFormCard.vue'
import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const props = withDefaults(defineProps<{ code?: string; name?: string }>(), { code: '', name: '' })

const { data, loading, handleSubmit } = useForm<AnonymousGuestJoinDetails>({
  initialValues: {
    code: props.code,
    name: props.name,
  },
  validator: ({ name }) => Boolean(name.trim()),
  toast: {
    loading: () => t('features.jam.join.joining'),
    success: () => t('features.jam.join.joined'),
  },
  onSubmit: async ({ code, name }) =>
    await anonymousGuestSession.join({ code: code.trim().toUpperCase(), name: name.trim() }),
})
</script>
