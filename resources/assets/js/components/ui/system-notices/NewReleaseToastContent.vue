<template>
  <span>{{ t('common.new_release', { app: appName, version }) }}</span>
  <a :href="releaseUrl" class="text-k-fg-70 hover:text-k-fg" rel="noopener" target="_blank">{{
    t('common.see_whats_new')
  }}</a>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'

defineProps<{ appName: string; version: string; releaseUrl: string }>()
</script>
