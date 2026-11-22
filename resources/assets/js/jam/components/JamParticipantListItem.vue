<template>
  <li class="flex items-center gap-3 py-2">
    <span class="relative shrink-0">
      <UserAvatar :user="participant" class="w-9" />
      <span
        :class="{ online }"
        :title="online ? t('features.jam.participants.online') : t('features.jam.participants.offline')"
        class="presence absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-k-bg"
        data-testid="presence"
      />
    </span>

    <span class="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
      {{ participant.name }}
      <span v-if="isCurrentUser" class="text-k-fg-50">{{ t('features.jam.participants.you') }}</span>
    </span>

    <span v-if="participant.role === 'host'" class="text-k-highlight text-sm">{{
      t('features.jam.participants.host')
    }}</span>
    <span
      v-else-if="participant.role === 'anonymous-guest'"
      class="text-k-fg-50 text-sm"
      :title="t('features.jam.participants.without_account')"
    >
      {{ t('features.jam.participants.guest') }}
    </span>

    <Btn
      v-if="removable"
      size="small"
      :title="t('features.jam.participants.remove')"
      variant="ghost"
      @click.prevent="remove"
    >
      {{ t('common.actions.remove') }}
    </Btn>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { userStore } from '@/stores/userStore'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { jamSession } from '@/jam/services/jamSession'
import type { JamParticipant } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import UserAvatar from '@/components/user/UserAvatar.vue'

const props = defineProps<{ participant: JamParticipant; online: boolean; manageable: boolean }>()

const { showConfirmDialog } = useDialogBox()
const { toastSuccess } = useMessageToaster()

const isCurrentUser = computed(() => props.participant.id === userStore.current.id)
const removable = computed(() => props.manageable && props.participant.role !== 'host')

const remove = async () => {
  if (!(await showConfirmDialog(t('features.jam.participants.confirm_remove', { name: props.participant.name })))) {
    return
  }

  try {
    await jamSession.removeParticipant(props.participant)
    toastSuccess(t('features.jam.participants.removed', { name: props.participant.name }))
  } catch (error: unknown) {
    useErrorHandler('dialog').handleHttpError(error)
  }
}
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.presence {
  @apply bg-k-fg-20;

  &.online {
    @apply bg-k-success;
  }
}
</style>
