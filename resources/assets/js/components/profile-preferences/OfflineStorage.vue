<template>
  <div class="space-y-6">
    <section v-if="!supported" class="text-k-fg-70">{{ t('settings.offline.unsupported') }}</section>

    <template v-else>
      <SettingGroup>
        <template #title>{{ t('settings.offline.usage') }}</template>
        <div class="space-y-2">
          <div class="flex items-center gap-4">
            <UsageMeter
              :limit="storageQuota"
              :used="storageUsage"
              :aria-label="t('settings.offline.usage_meter')"
              class="flex-1"
            />
            <span class="text-sm text-k-fg-70 whitespace-nowrap">{{ usageLabel }}</span>
          </div>
          <p class="text-sm text-k-fg-70">
            {{ tc('settings.offline.song_count', cachedSongCount) }}
          </p>
        </div>
      </SettingGroup>

      <section v-if="cachedSongCount" class="space-y-3">
        <Btn variant="destructive" @click.prevent="clearAll">{{ t('settings.offline.clear_all') }}</Btn>
      </section>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import { useOfflinePlayback } from '@/composables/useOfflinePlayback'
import { useDialogBox } from '@/composables/useDialogBox'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { formatBytes } from '@/utils/formatters'

import Btn from '@/components/ui/form/Btn.vue'
import UsageMeter from '@/components/ui/UsageMeter.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const { swReady, storageUsage, storageQuota, cachedSongCount, clearAllOfflineCache } = useOfflinePlayback()

const { showConfirmDialog } = useDialogBox()
const { toastSuccess } = useMessageToaster()

const supported = computed(() => swReady.value)

const usageLabel = computed(() => {
  if (!storageQuota.value) return formatBytes(storageUsage.value)
  return `${formatBytes(storageUsage.value)} / ${formatBytes(storageQuota.value)}`
})

const clearAll = async () => {
  if (await showConfirmDialog(t('settings.offline.confirm_clear'))) {
    await clearAllOfflineCache()
    toastSuccess(t('settings.offline.cleared'))
  }
}
</script>
