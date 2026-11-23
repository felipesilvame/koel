<template>
  <article class="space-y-3">
    <span v-if="model" class="block w-56 aspect-[1200/630] relative">
      <img :alt="t('features.jam.static.og_image')" :src="model" class="w-full h-full rounded-sm object-cover" />
      <button
        class="absolute inset-0 opacity-0 hover:opacity-100 focus-visible:opacity-100 bg-black/70 active:bg-black/85 transition-opacity"
        type="button"
        @click.prevent="model = ''"
      >
        {{ t('common.actions.remove') }}
      </button>
    </span>

    <FileInput accept="image/*" name="og_image" @change="onImageInputChange">
      {{ t('features.jam.static.pick_og_image') }}
    </FileInput>

    <p class="text-[.95rem] text-k-fg-70">{{ t('features.jam.static.og_image_help') }}</p>
  </article>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { useImageFileInput } from '@/composables/useImageFileInput'

import FileInput from '@/components/ui/form/FileInput.vue'

const model = defineModel<string | null>()

const { onImageInputChange } = useImageFileInput({
  onImageDataUrl: dataUrl => (model.value = dataUrl),
})
</script>
