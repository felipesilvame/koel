<template>
  <fieldset class="flex flex-col gap-3">
    <legend class="text-k-fg mb-3">{{ t('features.jam.static.rules') }}</legend>

    <label class="flex items-center gap-2">
      <CheckBox v-model="settings.allow_guest_queue" name="allow_guest_queue" />
      <span>{{ t('features.jam.settings.allow_guest_queue') }}</span>
    </label>

    <label class="flex items-center gap-2">
      <CheckBox v-model="settings.allow_guest_control" name="allow_guest_control" />
      <span>{{ t('features.jam.settings.allow_guest_control') }}</span>
    </label>

    <label class="flex items-center gap-2">
      <CheckBox v-model="settings.allow_anonymous_guests" name="allow_anonymous_guests" />
      <span>{{ t('features.jam.settings.allow_anonymous_guests') }}</span>
    </label>

    <label class="flex items-center gap-2">
      <CheckBox v-model="settings.auto_pause_when_empty" name="auto_pause_when_empty" />
      <span>{{ t('features.jam.static.auto_pause_when_empty') }}</span>
    </label>
  </fieldset>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import type { StaticJamSettings } from '@/jam/types'

import CheckBox from '@/components/ui/form/CheckBox.vue'

const settings = defineModel<StaticJamSettings>({ required: true })
</script>
