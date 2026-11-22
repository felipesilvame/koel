<template>
  <article class="flex items-stretch min-h-[32px] bg-k-fg-5 rounded-lg overflow-hidden">
    <span
      class="self-center min-w-0 flex-1 overflow-hidden whitespace-nowrap px-4 [mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]"
    >
      {{ upload.song_title ? `${upload.artist_name} — ${upload.song_title}` : upload.filename }}
    </span>
    <time
      :datetime="upload.created_at"
      :title="uploadedAt.toLocaleString(currentLocale())"
      class="self-center shrink-0 px-4 text-k-fg-50"
    >
      {{ t('library.duplicates.uploaded_ago', { time: formatTimeAgo(uploadedAt) }) }}
    </time>
    <Btn :disabled="keeping" class="h-full px-4!" icon-only unrounded variant="success" @click="keep">
      <Icon :icon="faCheck" />
      <span class="sr-only">{{ t('common.actions.keep') }}</span>
    </Btn>
    <Btn class="h-full px-4!" icon-only unrounded variant="destructive" @click="confirmDiscard">
      <Icon :icon="faTrashCan" />
      <span class="sr-only">{{ t('common.actions.discard') }}</span>
    </Btn>
  </article>
</template>

<script setup lang="ts">
import { faCheck, faTrashCan } from '@fortawesome/free-solid-svg-icons'
import { ref } from 'vue'
import { currentLocale, t } from '@/i18n'
import { formatTimeAgo } from '@/i18n/formatters'
import { useDialogBox } from '@/composables/useDialogBox'
import { uploadService } from '@/services/uploadService'

import Btn from '@/components/ui/form/Btn.vue'

import type { DuplicateUpload } from '@/services/uploadService'

const props = defineProps<{ upload: DuplicateUpload }>()

const uploadedAt = new Date(props.upload.created_at)

const { showConfirmDialog } = useDialogBox()

const keeping = ref(false)

const keep = async () => {
  keeping.value = true

  try {
    await uploadService.keepDuplicate(props.upload.id)
  } finally {
    keeping.value = false
  }
}

const confirmDiscard = async () => {
  if (await showConfirmDialog(t('library.duplicates.confirm_discard'))) {
    uploadService.discardDuplicate(props.upload.id)
  }
}
</script>
