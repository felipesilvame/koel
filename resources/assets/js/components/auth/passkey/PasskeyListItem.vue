<template>
  <li class="flex items-center gap-3 py-2.5">
    <div class="flex-1 min-w-0">
      <p class="truncate text-k-fg">{{ passkey.name }}</p>
      <p class="text-sm text-k-fg-50">{{ description }}</p>
    </div>
    <Btn size="small" variant="ghost" bordered @click.prevent="remove">{{ t('common.actions.remove') }}</Btn>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { formatTimeAgo } from '@/i18n/formatters'
import { passkeyService } from '@/services/passkeyService'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ passkey: Passkey }>()
const emit = defineEmits<{ (e: 'removed', passkey: Passkey): void }>()

const { showConfirmDialog } = useDialogBox()
const { toastSuccess } = useMessageToaster()
const { handleHttpError } = useErrorHandler('dialog')

const description = computed(() => {
  const lastUsed = props.passkey.last_used_at
    ? t('auth.passkey.last_used', { time: formatTimeAgo(new Date(props.passkey.last_used_at)) })
    : t('auth.passkey.never_used')

  return props.passkey.authenticator ? `${props.passkey.authenticator} · ${lastUsed}` : lastUsed
})

const remove = async () => {
  if (!(await showConfirmDialog(t('auth.passkey.confirm_remove', { name: props.passkey.name })))) {
    return
  }

  try {
    await passkeyService.remove(props.passkey)
    toastSuccess(t('auth.passkey.removed'))
    emit('removed', props.passkey)
  } catch (error: unknown) {
    handleHttpError(error)
  }
}
</script>
