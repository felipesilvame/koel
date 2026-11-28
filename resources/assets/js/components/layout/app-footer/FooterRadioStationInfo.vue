<template>
  <div class="station-info flex flex-1 items-center gap-4 min-w-0">
    <button
      :aria-label="t('player.expand')"
      :disabled="!station"
      class="shrink-0 size-16 rounded-md overflow-hidden bg-k-fg-5 disabled:cursor-default"
      type="button"
      @click="emit('expand')"
    >
      <img :src="logo" alt="" class="size-full object-cover" />
    </button>

    <div v-if="station" class="flex-1 min-w-0">
      <p class="text-lg text-k-fg truncate">{{ station.name }}</p>
      <NowPlayingByline :listen-only class="text-base text-k-fg-60" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { Ref } from 'vue'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { useBranding } from '@/composables/useBranding'

import NowPlayingByline from '@/components/layout/app-footer/NowPlayingByline.vue'

defineProps<{ listenOnly?: boolean }>()
const emit = defineEmits<{ (e: 'expand'): void }>()

const station = requireInjection<Ref<RadioStation | undefined>>(CurrentStreamableKey, ref())

const { cover: defaultCover } = useBranding()

const logo = computed(() => station.value?.logo ?? defaultCover)
</script>
