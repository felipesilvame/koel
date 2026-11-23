<template>
  <FormRow>
    <template #label>{{ t('features.jam.static.theme') }}</template>
    <SelectBox v-model="model" :aria-label="t('features.jam.static.theme')">
      <option :value="null">{{ t('features.jam.static.theme_none') }}</option>
      <option v-for="theme in themes" :key="theme.id" :value="theme.id">{{ theme.name }}</option>
    </SelectBox>
    <template #help>{{ t('features.jam.static.theme_help') }}</template>
  </FormRow>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { themeStore } from '@/stores/themeStore'

import FormRow from '@/components/ui/form/FormRow.vue'
import SelectBox from '@/components/ui/form/SelectBox.vue'

const model = defineModel<Theme['id'] | null>()

/** Only the creator of a custom theme can load it, so a room can't use one. */
const themes = computed(() => themeStore.all.filter(({ is_custom }) => !is_custom))
</script>
