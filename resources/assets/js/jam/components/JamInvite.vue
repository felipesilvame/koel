<template>
  <section class="flex flex-col gap-2">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">{{ t('features.jam.invite.title') }}</h3>

    <div class="flex flex-wrap items-center gap-4">
      <code class="text-3xl tracking-[0.3em] text-k-fg" data-testid="jam-code">{{ code }}</code>

      <Btn
        size="small"
        variant="neutral"
        :title="t('features.jam.invite.copy_code')"
        data-testid="copy-jam-code"
        @click.prevent="copyCode"
      >
        <Icon :icon="faCopy" />
        <span class="sr-only">{{ t('features.jam.invite.copy_code') }}</span>
      </Btn>

      <Btn
        size="small"
        variant="neutral"
        :title="t('features.jam.invite.show_qr')"
        data-testid="show-invite-qr"
        @click.prevent="showQrCode"
      >
        <Icon :icon="faQrcode" />
        <span class="sr-only">{{ t('features.jam.invite.show_qr') }}</span>
      </Btn>

      <Btn size="small" variant="neutral" @click.prevent="copyInviteLink">
        <Icon :icon="faLink" class="mr-1" />
        {{ t('features.jam.invite.copy_link') }}
      </Btn>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { faCopy, faLink, faQrcode } from '@fortawesome/free-solid-svg-icons'
import { t } from '@/i18n'
import { copyText } from '@/utils/helpers'
import { defineAsyncComponent } from 'vue'
import { useModal } from '@/composables/useModal'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { jamInviteShareLink } from '@/jam/utils/inviteLink'

import Btn from '@/components/ui/form/Btn.vue'

const JamInviteQrModal = defineAsyncComponent(() => import('@/jam/components/JamInviteQrModal.vue'))

const props = defineProps<{ code: string }>()

const { openModal } = useModal()
const { toastSuccess } = useMessageToaster()

const copyInviteLink = async () => {
  await copyText(jamInviteShareLink(props.code))
  toastSuccess(t('features.jam.invite.link_copied'))
}

const copyCode = async () => {
  await copyText(props.code)
  toastSuccess(t('features.jam.invite.code_copied'))
}

const showQrCode = () => openModal<'JAM_INVITE_QR'>(JamInviteQrModal, { code: props.code })
</script>
