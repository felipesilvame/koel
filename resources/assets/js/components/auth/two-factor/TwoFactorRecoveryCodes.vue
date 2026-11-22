<template>
  <div class="space-y-4">
    <AlertBox>{{ t('auth.two_factor.recovery_codes.save_warning') }}</AlertBox>

    <div class="group relative max-w-md">
      <ul
        class="flex flex-col gap-1 font-mono text-sm rounded-md border border-k-fg-10 bg-k-bg-50 p-4 select-all"
        data-testid="recovery-codes"
      >
        <li v-for="code in codes" :key="code">{{ code }}</li>
      </ul>

      <button
        type="button"
        :aria-label="t('auth.two_factor.recovery_codes.copy')"
        class="absolute top-2 right-2 p-2 rounded-md hover:bg-k-fg-10 cursor-pointer opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
        @click.prevent="copy"
      >
        <CopyIcon :size="16" />
      </button>
    </div>

    <Btn type="button" @click.prevent="$emit('dismiss')">{{ t('auth.two_factor.recovery_codes.saved') }}</Btn>
  </div>
</template>

<script lang="ts" setup>
import { CopyIcon } from 'lucide-vue-next'
import { t } from '@/i18n'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { copyText } from '@/utils/helpers'

import AlertBox from '@/components/ui/AlertBox.vue'
import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ codes: string[] }>()
defineEmits<{ (e: 'dismiss'): void }>()

const { toastSuccess } = useMessageToaster()

const copy = async () => {
  await copyText(props.codes.join('\n'))
  toastSuccess(t('auth.two_factor.recovery_codes.copied'))
}
</script>
