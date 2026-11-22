<template>
  <Btn size="small" variant="highlight" rounded @click.prevent="goToRecentlyPlayedScreen">{{
    t('common.actions.view_all')
  }}</Btn>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'

import Btn from '@/components/ui/form/Btn.vue'

const { go, url } = useRouter()
const goToRecentlyPlayedScreen = () => go(url('recently-played'))
</script>
