<template>
  <form
    :class="{ error: failed }"
    class="w-[288px] sm:border duration-500 p-7 rounded-xl border border-k-fg-3 bg-linear-to-b from-k-fg-3 to-k-fg-5 space-y-3"
    @submit.prevent="$emit('submit')"
  >
    <div class="text-center mb-8 -mt-44">
      <img :alt="t('common.logo')" class="inline-block max-h-32 object-contain" :src="customLogo || logo" width="156" />
    </div>

    <slot />
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useBranding } from '@/composables/useBranding'

withDefaults(defineProps<{ failed?: boolean; customLogo?: string | null }>(), { failed: false, customLogo: null })
defineEmits<{ (e: 'submit'): void }>()

const { logo } = useBranding()
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

@keyframes shake {
  8%,
  41% {
    transform: translateX(-10px);
  }
  25%,
  58% {
    transform: translateX(10px);
  }
  75% {
    transform: translateX(-5px);
  }
  92% {
    transform: translateX(5px);
  }
  0%,
  100% {
    transform: translateX(0);
  }
}

form.error {
  @apply border-red-500;
  animation: shake 0.5s;
}
</style>
