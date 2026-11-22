<template>
  <button
    v-koel-tooltip
    :class="{ active: mode !== 'NO_REPEAT' }"
    class="relative text-k-fg-30"
    data-testid="repeat-mode-switch"
    type="button"
    @click.prevent="changeMode"
  >
    <Repeat1 v-if="mode === 'REPEAT_ONE'" :size="16" />
    <Repeat v-else :size="16" />
    <span class="sr-only">{{ t('player.repeat_mode', { mode: t(`player.repeat_modes.${mode}`) }) }}</span>
  </button>
</template>

<script lang="ts" setup>
import { Repeat, Repeat1 } from 'lucide-vue-next'
import { toRef } from 'vue'
import { t } from '@/i18n'
import { preferenceStore } from '@/stores/preferenceStore'
import { playback } from '@/services/playbackManager'

const mode = toRef(preferenceStore.state, 'repeat_mode')

const changeMode = () => playback().rotateRepeatMode()
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
.active {
  @apply text-k-fg-70;
}

button::after {
  content: '';
  @apply absolute -inset-3;
}
</style>
