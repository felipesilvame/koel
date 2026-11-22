import { computed, watch } from 'vue'
import { t } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { useDialogBox } from '@/composables/useDialogBox'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { zipDownloadService } from '@/services/zipDownloadService'
import { formatBytes } from '@/utils/formatters'

import ProgressRing from '@/components/ui/ProgressRing.vue'

export const useZipDownloadToast = () => {
  const { toastPromise, dismissToast } = useMessageToaster()
  const { showConfirmDialog } = useDialogBox()
  const { state } = zipDownloadService

  let currentToastId: string | null = null

  const progress = computed(() => {
    const [done, total] = state.allSizesKnown
      ? [state.bytesDone, state.bytesTotal]
      : [state.itemsDone, state.itemsTotal]

    return total ? Math.min(100, (done / total) * 100) : 0
  })

  const progressDetails = computed(() => {
    const items = t('library.download.items_progress', {
      done: formatNumber(state.itemsDone),
      total: formatNumber(state.itemsTotal),
    })

    return state.allSizesKnown
      ? `${items} · ${t('common.progress_of', { done: formatBytes(state.bytesDone), total: formatBytes(state.bytesTotal) })}`
      : items
  })

  const confirmCancel = async () => {
    if (await showConfirmDialog(t('library.download.confirm_cancel'))) {
      zipDownloadService.cancel()
    }
  }

  const waitForArchive = async () => {
    await zipDownloadService.building

    if (state.status === 'failed') {
      throw new Error(state.error)
    }

    return state.status
  }

  const saveArchive = (toastId: string) => {
    zipDownloadService.save()
    dismissToast(toastId)
  }

  const dismissUnsavedArchive = () => state.status === 'ready' && zipDownloadService.dismiss()

  const toastZipDownload = () => {
    currentToastId && dismissToast(currentToastId)

    const toastId = toastPromise(waitForArchive(), {
      loading: {
        content: t('library.download.preparing'),
        icon: ProgressRing,
        iconProps: { value: progress, title: progressDetails, class: 'size-4' },
        actions: [
          {
            label: t('common.actions.cancel'),
            handler: confirmCancel,
          },
        ],
      },
      success: {
        content: t('library.download.ready'),
        actions: [
          {
            label: t('common.actions.save'),
            handler: () => saveArchive(toastId),
            primary: true,
          },
        ],
        onDismiss: dismissUnsavedArchive,
      },
      warning: status => (status === 'ready' ? undefined : t('library.download.canceled')),
      error: () => state.error,
    })

    currentToastId = toastId
  }

  watch(
    () => state.status,
    status => status === 'zipping' && toastZipDownload(),
  )
}
