<template>
  <div v-koel-focus class="md:w-[480px]" data-testid="jam-invite-qr" tabindex="0" @keydown.esc="close">
    <header class="items-center gap-4">
      <h1 class="flex-1">{{ t('features.jam.invite.scan') }}</h1>
      <button class="w-8 h-8 rounded-full text-k-fg-70 hover:text-k-fg hover:bg-k-fg-5" type="button" @click="close">
        <Icon :icon="faTimes" fixed-width />
        <span class="sr-only">{{ t('common.actions.close') }}</span>
      </button>
    </header>

    <main class="flex flex-col items-center gap-3">
      <img
        v-if="qrCodeDataUrl"
        :src="qrCodeDataUrl"
        :alt="t('features.jam.invite.qr_alt')"
        class="size-64 rounded-lg bg-white"
      />
      <p class="text-k-fg-70 text-sm break-all text-center">{{ inviteLink }}</p>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { faTimes } from '@fortawesome/free-solid-svg-icons'
import { toDataURL } from 'qrcode'
import { onMounted, ref } from 'vue'
import { t } from '@/i18n'
import { jamInviteShareLink } from '@/jam/utils/inviteLink'

const props = defineProps<{ code: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const inviteLink = jamInviteShareLink(props.code)
const qrCodeDataUrl = ref('')

const close = () => emit('close')

onMounted(async () => {
  qrCodeDataUrl.value = await toDataURL(inviteLink, { margin: 2, width: 512 })
})
</script>
