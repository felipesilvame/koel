<template>
  <span v-koel-tooltip class="opacity-50!">
    <Icon :icon="faCloudArrowDown" />
    <span class="sr-only">{{ t('common.available_offline') }}</span>
  </span>
</template>

<script lang="ts" setup>
import { faCloudArrowDown } from '@fortawesome/free-solid-svg-icons'
import { t } from '@/i18n'
</script>
