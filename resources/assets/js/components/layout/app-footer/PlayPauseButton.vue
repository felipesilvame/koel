<template>
  <FooterButton :class="variant" class="aspect-square rounded-full has-[.icon-play]:indent-[0.23rem]">
    <Icon v-if="playing" :icon="faPause" />
    <Icon v-else :icon="faPlay" class="icon-play" />
    <span class="sr-only">{{ label }}</span>
  </FooterButton>
</template>

<script lang="ts" setup>
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons'

import FooterButton from '@/components/layout/app-footer/FooterButton.vue'

defineProps<{ playing: boolean; label: string; variant: 'plain' | 'filled' }>()
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.plain {
  @apply w-12 text-3xl hover:bg-k-fg-10;
}

.filled {
  @apply w-20 text-3xl bg-k-fg text-k-bg transition-transform duration-200 hover:scale-105 hover:text-k-bg;
}

.plain::after,
.filled::after {
  content: none;
}
</style>
