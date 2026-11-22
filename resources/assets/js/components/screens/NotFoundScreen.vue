<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">{{ t('nav.screens.not_found') }}</ScreenHeader>
    </template>

    <ScreenEmptyState>
      <template #icon>
        <Icon :icon="faKiwiBird" :mask="faMap" transform="shrink-12" />
      </template>

      {{ t('library.not_found') }}
    </ScreenEmptyState>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { faKiwiBird, faMap } from '@fortawesome/free-solid-svg-icons'

import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import ScreenEmptyState from '@/components/ui/ScreenEmptyState.vue'
import ScreenBase from '@/components/screens/ScreenBase.vue'
import { t } from '@/i18n'
</script>
