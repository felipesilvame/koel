<template>
  <p aria-live="polite" class="flex items-center gap-2 text-k-fg-70" role="status">
    <LoaderCircleIcon :size="16" class="animate-spin motion-reduce:animate-none" />
    {{ t('features.audio_features.analyzing') }}
  </p>
</template>

<script lang="ts" setup>
import { LoaderCircleIcon } from 'lucide-vue-next'
import { t } from '@/i18n'
</script>
