<template>
  <section class="flex flex-col gap-4">
    <VirtualScroller :item-height="ROW_HEIGHT" :items="songs" class="flex-1 -mr-6 pr-6">
      <template #default="{ item }: { item: DuplicateUpload }">
        <div :key="item.id" :style="{ height: `${ROW_HEIGHT}px`, paddingBottom: `${ROW_GAP}px` }">
          <DuplicateUploadItem :upload="item" class="h-full" />
        </div>
      </template>
    </VirtualScroller>

    <footer class="flex justify-end gap-2">
      <Btn :disabled="keepingAll" variant="success" @click="keepAll">{{ t('library.duplicates.keep_all') }}</Btn>
      <Btn variant="destructive" @click="confirmDiscardAll">{{ t('library.duplicates.discard_all') }}</Btn>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { t } from '@/i18n'
import { useDialogBox } from '@/composables/useDialogBox'
import { uploadService } from '@/services/uploadService'

import Btn from '@/components/ui/form/Btn.vue'
import DuplicateUploadItem from '@/components/ui/upload/DuplicateUploadItem.vue'
import VirtualScroller from '@/components/ui/VirtualScroller.vue'

import type { DuplicateUpload } from '@/services/uploadService'

defineProps<{ songs: DuplicateUpload[] }>()

const ROW_GAP = 6
const ROW_HEIGHT = 36 + ROW_GAP

const { showConfirmDialog } = useDialogBox()

const keepingAll = ref(false)

const keepAll = async () => {
  keepingAll.value = true

  try {
    await uploadService.keepAllDuplicates()
  } finally {
    keepingAll.value = false
  }
}

const confirmDiscardAll = async () => {
  if (await showConfirmDialog(t('library.duplicates.confirm_discard_all'))) {
    uploadService.discardAllDuplicates()
  }
}
</script>
