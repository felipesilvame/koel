<template>
  <div v-koel-focus class="md:w-[480px]" data-testid="jam-invite-qr" tabindex="0" @keydown.esc="close">
    <header class="items-center gap-4">
      <h1 class="flex-1">Scan to join</h1>
      <button class="w-8 h-8 rounded-full text-k-fg-70 hover:text-k-fg hover:bg-k-fg-5" type="button" @click="close">
        <Icon :icon="faTimes" fixed-width />
        <span class="sr-only">Close</span>
      </button>
    </header>

    <main class="flex flex-col items-center gap-3">
      <img
        v-if="qrCodeDataUrl"
        :src="qrCodeDataUrl"
        alt="QR code of the Jam invite link"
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
import { jamInviteLink } from '@/jam/utils/inviteLink'

const props = defineProps<{ code: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const inviteLink = jamInviteLink(props.code)
const qrCodeDataUrl = ref('')

const close = () => emit('close')

onMounted(async () => {
  qrCodeDataUrl.value = await toDataURL(inviteLink, { margin: 2, width: 512 })
})
</script>
