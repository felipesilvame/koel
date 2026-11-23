<template>
  <div class="grid gap-x-8 gap-y-5 md:grid-cols-2">
    <div class="space-y-5">
      <slot />

      <FormRow>
        <template #label>{{ t('features.jam.settings.name') }}</template>
        <TextInput
          v-model="name"
          v-koel-focus
          maxlength="120"
          name="name"
          :placeholder="t('features.jam.static.name_placeholder')"
          required
        />
      </FormRow>

      <FormRow>
        <template #label>{{ t('features.jam.static.code') }}</template>
        <TextInput
          v-model="code"
          :maxlength="STATIC_JAM_CODE_MAX_LENGTH"
          :pattern="STATIC_JAM_CODE_PATTERN"
          :required="codeRequired"
          :title="t('features.jam.static.code_format')"
          autocomplete="off"
          class="lowercase"
          minlength="3"
          name="code"
          :placeholder="t('features.jam.static.code_placeholder')"
        />
        <template #help>
          <span v-if="permanentLink" class="break-all">{{ permanentLink }}</span>
          <span v-else>{{ t('features.jam.static.code_help') }}</span>
        </template>
      </FormRow>

      <StaticJamDescriptionField v-model="description" />
      <RoomThemeField v-model="theme" />
    </div>

    <div class="space-y-5">
      <ArtworkField v-model="logo">{{ t('features.jam.static.pick_logo') }}</ArtworkField>
      <JamLinkImageField v-model="ogImage" />
      <StaticJamRuleFields v-model="settings" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { jamInviteShareLink, STATIC_JAM_CODE_MAX_LENGTH, STATIC_JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'
import type { StaticJamSettings } from '@/jam/types'

import ArtworkField from '@/components/ui/form/ArtworkField.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import JamLinkImageField from '@/jam/components/static/JamLinkImageField.vue'
import RoomThemeField from '@/jam/components/static/RoomThemeField.vue'
import StaticJamDescriptionField from '@/jam/components/static/StaticJamDescriptionField.vue'
import StaticJamRuleFields from '@/jam/components/static/StaticJamRuleFields.vue'

withDefaults(defineProps<{ codeRequired?: boolean }>(), { codeRequired: false })

const name = defineModel<string>('name')
const code = defineModel<string>('code')
const description = defineModel<string>('description')
const theme = defineModel<Theme['id'] | null>('theme')
const logo = defineModel<string | null>('logo')
const ogImage = defineModel<string | null>('ogImage')
const settings = defineModel<StaticJamSettings>('settings', { required: true })

const permanentLink = computed(() => {
  const trimmedCode = code.value?.trim().toLowerCase()

  return trimmedCode ? jamInviteShareLink(trimmedCode, true) : null
})
</script>
