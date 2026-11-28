<template>
  <SideSheetButton
    id="extraTabLyrics"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: value === 'Lyrics' }"
    data-testid="side-sheet-lyrics-tab-header"
    role="tab"
    @click.prevent="toggleTab('Lyrics')"
  >
    <Icon :icon="faFeather" fixed-width />
    <span class="sr-only">{{ t('nav.side_sheet.lyrics') }}</span>
  </SideSheetButton>
  <SideSheetButton
    id="extraTabArtist"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: value === 'Artist' }"
    data-testid="side-sheet-artist-tab-header"
    role="tab"
    @click.prevent="toggleTab('Artist')"
  >
    <MicVocalIcon :size="18" />
    <span class="sr-only">{{ t('nav.side_sheet.artist_info') }}</span>
  </SideSheetButton>
  <SideSheetButton
    id="extraTabAlbum"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: value === 'Album' }"
    data-testid="side-sheet-album-tab-header"
    role="tab"
    @click.prevent="toggleTab('Album')"
  >
    <Icon :icon="faCompactDisc" fixed-width />
    <span class="sr-only">{{ t('nav.side_sheet.album_info') }}</span>
  </SideSheetButton>
  <SideSheetButton
    v-if="useYouTube"
    id="extraTabYouTube"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: value === 'YouTube' }"
    data-testid="side-sheet-youtube-tab-header"
    role="tab"
    @click.prevent="toggleTab('YouTube')"
  >
    <Icon :icon="faYoutube" fixed-width />
    <span class="sr-only">{{ t('nav.side_sheet.youtube') }}</span>
  </SideSheetButton>
</template>

<script lang="ts" setup>
import { faCompactDisc, faFeather } from '@fortawesome/free-solid-svg-icons'
import { MicVocalIcon } from 'lucide-vue-next'
import { faYoutube } from '@fortawesome/free-brands-svg-icons'
import { computed } from 'vue'
import { t } from '@/i18n'
import { useThirdPartyServices } from '@/composables/useThirdPartyServices'

import SideSheetButton from '@/components/layout/main-wrapper/side-sheet/SideSheetButton.vue'

const props = withDefaults(defineProps<{ modelValue?: SideSheetTab | null; tooltipPlacement?: 'left' | 'bottom' }>(), {
  modelValue: null,
  tooltipPlacement: 'left',
})

const emit = defineEmits<{ (e: 'update:modelValue', value: SideSheetTab | null): void }>()

const { useYouTube } = useThirdPartyServices()

const value = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

const toggleTab = (tab: SideSheetTab) => (value.value = value.value === tab ? null : tab)
</script>
