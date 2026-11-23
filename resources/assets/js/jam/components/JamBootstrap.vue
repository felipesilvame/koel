<template>
  <slot />
</template>

<script lang="ts" setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { logger } from '@/utils/logger'
import { jamNotifier } from '@/jam/services/jamNotifier'
import { jamSession } from '@/jam/services/jamSession'
import { staticJamStore } from '@/jam/stores/staticJamStore'

const { toastInfo } = useMessageToaster()

jamNotifier.use(toastInfo)

onMounted(() => {
  jamSession.resume().catch(logger.error)
  staticJamStore.fetchOwn().catch(logger.error)
})

onBeforeUnmount(() => jamSession.exit({ restoreQueue: false }))
</script>
