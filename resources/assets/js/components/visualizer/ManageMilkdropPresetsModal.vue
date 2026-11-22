<template>
  <div v-koel-focus class="md:w-[560px]" tabindex="0" @keydown.esc="close">
    <header class="items-center gap-4">
      <h1 class="flex-1">{{ t('player.milkdrop.title') }}</h1>
      <Btn bordered variant="ghost" @click="fileInput?.click()">{{ t('common.actions.import') }}</Btn>
      <input
        ref="fileInput"
        accept=".milk"
        :aria-label="t('player.milkdrop.files')"
        class="hidden"
        multiple
        type="file"
        @change="importPresets"
      />
      <button
        class="w-8 h-8 inline-grid place-items-center rounded-full text-k-fg-70 hover:text-k-fg hover:bg-k-fg-5"
        type="button"
        @click="close"
      >
        <XIcon :size="16" />
        <span class="sr-only">{{ t('common.actions.close') }}</span>
      </button>
    </header>

    <main class="flex flex-col gap-4">
      <i18n-t keypath="player.milkdrop.saved_locally" scope="global" tag="p" class="text-k-fg-50 text-sm">
        <template #link>
          <a
            :href="PRESET_DOWNLOAD_URL"
            class="inline-flex items-center gap-1 text-k-highlight hover:text-k-fg"
            target="_blank"
          >
            {{ t('player.milkdrop.here') }}
            <ExternalLinkIcon :size="12" />
          </a>
        </template>
      </i18n-t>

      <TextInput
        v-if="state.names.length"
        v-model="keywords"
        :aria-label="t('player.milkdrop.search')"
        :placeholder="t('common.search_placeholder')"
        type="search"
      />

      <ul v-if="shownNames.length" class="max-h-[50vh] overflow-auto">
        <MilkdropPresetListItem v-for="name in shownNames" :key="name" :name />
      </ul>
      <p v-else class="text-k-fg-50">
        {{ state.names.length ? t('player.milkdrop.no_match') : t('player.milkdrop.none') }}
      </p>

      <p v-if="matchingNames.length > shownNames.length" class="text-k-fg-50 text-sm">
        {{
          t('player.milkdrop.showing', {
            shown: formatNumber(shownNames.length),
            total: formatNumber(matchingNames.length),
          })
        }}
      </p>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { ExternalLinkIcon, XIcon } from 'lucide-vue-next'
import { computed, ref, toRef } from 'vue'
import { t, tc } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { milkdropPresetStore } from '@/stores/milkdropPresetStore'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useFuzzySearch } from '@/composables/useFuzzySearch'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import MilkdropPresetListItem from '@/components/visualizer/MilkdropPresetListItem.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const PRESET_DOWNLOAD_URL = 'https://github.com/projectM-visualizer/presets-cream-of-the-crop'
const SHOWN_LIMIT = 200

const { state } = milkdropPresetStore
const { toastSuccess, toastWarning } = useMessageToaster()

const keywords = ref('')
const fileInput = ref<HTMLInputElement>()

const fuzzy = useFuzzySearch(toRef(state, 'names'), [])

const matchingNames = computed(() => {
  const names = state.names

  return keywords.value.trim() ? fuzzy.search(keywords.value) : names
})

const shownNames = computed(() => matchingNames.value.slice(0, SHOWN_LIMIT))

const importPresets = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const { importedNames, skippedCount } = await milkdropPresetStore.importFiles(input.files ?? [])

  input.value = ''

  if (importedNames.length) {
    toastSuccess(tc('player.milkdrop.imported', importedNames.length))
  }

  if (skippedCount) {
    toastWarning(tc('player.milkdrop.skipped', skippedCount))
  }
}

const close = () => emit('close')
</script>
