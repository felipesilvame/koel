<template>
  <header class="flex gap-2 items-center">
    <template v-if="!saveDialogOpen">
      <SelectBox
        :model-value="selectedId"
        class="bg-black/30! text-white!"
        :aria-label="t('player.equalizer.select')"
        @update:model-value="id => emit('select', id)"
      >
        <option :value="null" disabled>{{ t('player.equalizer.preset') }}</option>
        <template v-if="customPresets.length">
          <optgroup :label="t('player.equalizer.built_in')">
            <option v-for="preset in builtInPresets" :key="preset.id ?? ''" :value="preset.id ?? ''">
              {{ builtInPresetName(preset) }}
            </option>
          </optgroup>
          <optgroup :label="t('player.equalizer.custom')">
            <option v-for="preset in customPresets" :key="preset.id ?? ''" :value="preset.id ?? ''">
              {{ preset.name }}
            </option>
          </optgroup>
        </template>
        <option v-for="preset in builtInPresets" v-else :key="preset.id ?? ''" :value="preset.id ?? ''">
          {{ builtInPresetName(preset) }}
        </option>
      </SelectBox>

      <Btn v-if="isModified" variant="ghost" @click.prevent="saveDialogOpen = true">{{
        t('common.actions.save_as')
      }}</Btn>
      <Btn v-if="customSelected" variant="ghost" @click.prevent="emit('delete')">{{ t('common.actions.delete') }}</Btn>
    </template>

    <EqualizerSavePresetForm v-else @submit="commitSave" @cancel="saveDialogOpen = false" />
  </header>
</template>

<script lang="ts" setup>
import { ref, toRef } from 'vue'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'
import { equalizerPresets as builtInPresets } from '@/config/audio'
import { equalizerStore } from '@/stores/equalizerStore'

import Btn from '@/components/ui/form/Btn.vue'
import SelectBox from '@/components/ui/form/SelectBox.vue'
import EqualizerSavePresetForm from '@/components/ui/equalizer/EqualizerSavePresetForm.vue'

defineProps<{
  selectedId: string | null
  isModified: boolean
  customSelected: boolean
}>()

const emit = defineEmits<{
  (e: 'select', id: string | null): void
  (e: 'save', name: string): void
  (e: 'delete'): void
}>()

const customPresets = toRef(equalizerStore.state, 'customPresets')

const builtInPresetNameKeys: Record<string, MessageKey> = {
  Default: 'player.equalizer.presets.default',
  Classical: 'player.equalizer.presets.classical',
  Club: 'player.equalizer.presets.club',
  Dance: 'player.equalizer.presets.dance',
  'Full Bass': 'player.equalizer.presets.full_bass',
  'Full Treble': 'player.equalizer.presets.full_treble',
  Headphone: 'player.equalizer.presets.headphone',
  'Large Hall': 'player.equalizer.presets.large_hall',
  Live: 'player.equalizer.presets.live',
  Pop: 'player.equalizer.presets.pop',
  Reggae: 'player.equalizer.presets.reggae',
  Rock: 'player.equalizer.presets.rock',
  'Soft Rock': 'player.equalizer.presets.soft_rock',
  Techno: 'player.equalizer.presets.techno',
}

const builtInPresetName = ({ name }: EqualizerPreset) => {
  const nameKey = name ? builtInPresetNameKeys[name] : undefined

  return nameKey ? t(nameKey) : name
}
const saveDialogOpen = ref(false)

const commitSave = (name: string) => {
  emit('save', name)
  saveDialogOpen.value = false
}
</script>
