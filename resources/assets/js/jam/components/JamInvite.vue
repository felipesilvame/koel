<template>
  <section class="flex flex-col gap-2">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">Invite</h3>

    <div class="flex flex-wrap items-center gap-4">
      <code class="text-3xl tracking-[0.3em] text-k-fg" data-testid="jam-code">{{ code }}</code>

      <Btn size="small" variant="neutral" title="Copy Jam code" data-testid="copy-jam-code" @click.prevent="copyCode">
        <Icon :icon="faCopy" />
        <span class="sr-only">Copy Jam code</span>
      </Btn>
      
      <Btn size="small" variant="neutral" title="Show QR code" data-testid="show-invite-qr" @click.prevent="showQrCode">
        <Icon :icon="faQrcode" />
        <span class="sr-only">Show QR code</span>
      </Btn>

      <Btn size="small" variant="neutral" @click.prevent="copyInviteLink">
        <Icon :icon="faLink" class="mr-1" />
        Copy invite link
      </Btn>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { faCopy, faLink, faQrcode } from '@fortawesome/free-solid-svg-icons'
import { copyText } from '@/utils/helpers'
import { defineAsyncComponent } from 'vue'
import { useModal } from '@/composables/useModal'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { jamInviteLink } from '@/jam/utils/inviteLink'

import Btn from '@/components/ui/form/Btn.vue'

const JamInviteQrModal = defineAsyncComponent(() => import('@/jam/components/JamInviteQrModal.vue'))

const props = defineProps<{ code: string }>()

const { openModal } = useModal()
const { toastSuccess } = useMessageToaster()

const copyInviteLink = async () => {
  await copyText(jamInviteLink(props.code))
  toastSuccess('Invite link copied.')
}

const copyCode = async () => {
  await copyText(props.code)
  toastSuccess('Jam code copied.')
}

const showQrCode = () => openModal<'JAM_INVITE_QR'>(JamInviteQrModal, { code: props.code })
</script>
