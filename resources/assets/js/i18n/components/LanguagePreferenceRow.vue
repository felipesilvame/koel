<template>
  <div class="flex items-center gap-3">
    <span class="shrink-0">{{ t('settings.language.label') }}</span>
    <SelectBox v-model="locale" :aria-label="t('settings.language.label')" class="w-auto!">
      <option v-for="option in SUPPORTED_LOCALES" :key="option" :value="option">
        {{ t(`settings.language.options.${option}`) }}
      </option>
    </SelectBox>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { i18n, SUPPORTED_LOCALES, t } from '@/i18n'
import { preferenceStore } from '@/stores/preferenceStore'

import SelectBox from '@/components/ui/form/SelectBox.vue'

const locale = computed({
  get: () => i18n.global.locale.value,
  set: value => preferenceStore.set('locale', value),
})
</script>
