<template>
  <span>
    <Btn size="small" variant="success" v-if="shouldShowInviteButton" @click.prevent="inviteCollaborators">{{
      t('common.actions.invite')
    }}</Btn>
    <Icon v-if="creatingInviteLink" :icon="faCircleNotch" class="text-k-success" spin />
  </span>
</template>

<script lang="ts" setup>
import { faCircleNotch } from '@fortawesome/free-solid-svg-icons'
import { computed, ref, toRefs } from 'vue'
import { t } from '@/i18n'
import { playlistCollaborationService } from '@/services/playlistCollaborationService'
import { copyText } from '@/utils/helpers'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ playlist: Playlist }>()
const { playlist } = toRefs(props)

const { toastSuccess } = useMessageToaster()

const creatingInviteLink = ref(false)
const shouldShowInviteButton = computed(() => !creatingInviteLink.value)

const inviteCollaborators = async () => {
  creatingInviteLink.value = true

  try {
    await copyText(await playlistCollaborationService.createInviteLink(playlist.value))
    toastSuccess(t('playlists.collaboration.invite_copied'))
  } finally {
    creatingInviteLink.value = false
  }
}
</script>
