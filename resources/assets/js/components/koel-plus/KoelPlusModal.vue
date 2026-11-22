<template>
  <div class="plus max-w-[480px] flex flex-col items-center" data-testid="koel-plus" tabindex="0" @keydown.esc="close">
    <img
      alt="Koel Plus"
      class="mt-[-48px] rounded-full border-[6px] border-k-fg"
      src="@/../img/koel-plus.svg"
      width="96"
    />

    <main class="px-8! py-5! text-center flex flex-col gap-5">
      <div>
        {{ t('settings.plus.intro') }}<br />
        <i18n-t keypath="settings.plus.pay_once" scope="global">
          <template #once>
            <em>{{ t('settings.plus.once') }}</em>
          </template>
        </i18n-t>
      </div>

      <div v-show="!showingActivateLicenseForm" class="space-x-3" data-testid="buttons">
        <Btn size="large" variant="destructive" :disabled="openingCheckout" @click.prevent="openPurchaseOverlay">
          {{ t('settings.plus.purchase') }}
        </Btn>
        <Btn size="large" variant="success" @click.prevent="showActivateLicenseForm">{{
          t('settings.plus.have_license')
        }}</Btn>
      </div>

      <div v-if="showingActivateLicenseForm" class="flex gap-3" data-testid="activateForm">
        <ActivateLicenseForm v-if="showingActivateLicenseForm" class="flex-1" />
        <Btn variant="neutral" class="cancel" @click.prevent="hideActivateLicenseForm">{{
          t('common.actions.cancel')
        }}</Btn>
      </div>

      <div class="text-[0.9rem] text-k-fg-70">
        <i18n-t keypath="settings.plus.more_info" scope="global">
          <template #link>
            <a href="https://koel.dev#plus" target="_blank">koel.dev</a>
          </template>
        </i18n-t>
      </div>
    </main>

    <footer class="w-full text-center bg-black/20">
      <Btn variant="neutral" data-testid="close-modal-btn" rounded @click.prevent="close">{{
        t('common.actions.close')
      }}</Btn>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { t } from '@/i18n'
import { useKoelPlus } from '@/composables/useKoelPlus'
import { useDialogBox } from '@/composables/useDialogBox'

import Btn from '@/components/ui/form/Btn.vue'
import ActivateLicenseForm from '@/components/koel-plus/ActivateLicenseForm.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const { checkoutUrl, loadLemonSqueezy } = useKoelPlus()
const { showErrorDialog } = useDialogBox()

const close = () => emit('close')

const showingActivateLicenseForm = ref(false)
const openingCheckout = ref(false)

const openPurchaseOverlay = async () => {
  openingCheckout.value = true

  try {
    const lemonSqueezy = await loadLemonSqueezy()
    lemonSqueezy.Url.Open(checkoutUrl.value)
    close()
  } catch {
    showErrorDialog(t('settings.plus.checkout_failed'))
  } finally {
    openingCheckout.value = false
  }
}

const showActivateLicenseForm = () => (showingActivateLicenseForm.value = true)
const hideActivateLicenseForm = () => (showingActivateLicenseForm.value = false)
</script>
