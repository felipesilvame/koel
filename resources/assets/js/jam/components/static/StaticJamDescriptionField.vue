<template>
  <FormRow>
    <template #label>{{ t('common.description') }}</template>
    <TextArea
      v-model="model"
      :maxlength="DESCRIPTION_MAX_LENGTH"
      class="h-28"
      name="description"
      :placeholder="t('features.jam.static.description_placeholder')"
    />
    <template #help>
      <span class="tabular-nums" data-testid="description-count">
        {{ model?.length ?? 0 }} / {{ DESCRIPTION_MAX_LENGTH }}
      </span>
    </template>
  </FormRow>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { DESCRIPTION_MAX_LENGTH } from '@/jam/utils/staticJamPayload'

import FormRow from '@/components/ui/form/FormRow.vue'
import TextArea from '@/components/ui/form/TextArea.vue'

const model = defineModel<string>()
</script>
