<template>
  <li class="flex items-center gap-3 py-2">
    <span class="relative shrink-0">
      <UserAvatar :user="participant" class="w-9" />
      <span
        :class="{ online }"
        :title="online ? 'Listening now' : 'Not connected'"
        class="presence absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-k-bg"
        data-testid="presence"
      />
    </span>

    <span class="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
      {{ participant.name }}
      <span v-if="isCurrentUser" class="text-k-fg-50">(you)</span>
    </span>

    <span v-if="participant.role === 'host'" class="text-k-highlight text-sm">Host</span>
    <span
      v-else-if="participant.role === 'anonymous-guest'"
      class="text-k-fg-50 text-sm"
      title="Listening without an account"
    >
      Guest
    </span>

    <Btn v-if="removable" size="small" title="Remove from the Jam" variant="ghost" @click.prevent="remove">
      Remove
    </Btn>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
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
  if (!(await showConfirmDialog(`Remove ${props.participant.name} from the Jam?`))) {
    return
  }

  try {
    await jamSession.removeParticipant(props.participant)
    toastSuccess(`${props.participant.name} was removed from the Jam.`)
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
