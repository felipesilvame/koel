<template>
  <div class="flex items-center gap-2 cursor-pointer">
    <CheckBox
      v-model="preferences.transcode_on_mobile"
      class="shrink-0"
      data-testid="transcode_on_mobile"
      name="transcode_on_mobile"
    />
    <span>
      {{ t('settings.preferences.transcode_before') }}
      <select
        v-model="preferences.transcode_quality"
        :disabled="!preferences.transcode_on_mobile"
        class="appearance-auto rounded-sm bg-k-bg-input text-k-fg-input px-1"
      >
        <option v-for="quality in [64, 96, 128, 192, 256, 320]" :key="quality" :value="quality">
          {{ quality }}
        </option>
      </select>
      {{ t('settings.preferences.transcode_after') }}
    </span>
  </div>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { preferenceStore as preferences } from '@/stores/preferenceStore'

import CheckBox from '@/components/ui/form/CheckBox.vue'
</script>
