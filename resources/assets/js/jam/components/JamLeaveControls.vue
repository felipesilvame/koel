<template>
  <section class="flex flex-col gap-3">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">{{ t('features.jam.leave.title') }}</h3>

    <div v-if="isHost && otherParticipants.length" class="flex flex-wrap items-center gap-3">
      <label class="flex items-center gap-2">
        <span>{{ t('features.jam.leave.hand_over_to') }}</span>
        <SelectBox v-model="newHostId" :aria-label="t('features.jam.leave.new_host')" class="w-auto!">
          <option v-for="participant in otherParticipants" :key="participant.id" :value="participant.id">
            {{ participant.name }}
          </option>
        </SelectBox>
      </label>
      <Btn size="small" variant="neutral" @click.prevent="emit('leave', newHostId)">{{
        t('features.jam.leave.hand_over_and_leave')
      }}</Btn>
    </div>

    <div class="flex flex-wrap gap-3">
      <Btn v-if="isHost && !isStatic" size="small" variant="destructive" @click.prevent="emit('end')">{{
        t('features.jam.leave.end')
      }}</Btn>
      <Btn v-else size="small" variant="neutral" @click.prevent="emit('leave')">{{
        t('features.jam.leave.leave')
      }}</Btn>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import type { JamParticipant } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import SelectBox from '@/components/ui/form/SelectBox.vue'

const props = withDefaults(
  defineProps<{
    participants: JamParticipant[]
    isHost: boolean
    /** A static Jam's room stays open when its host leaves, so there is nothing to end */
    isStatic?: boolean
  }>(),
  { isStatic: false },
)

const emit = defineEmits<{
  (e: 'leave', newHostId?: User['id']): void
  (e: 'end'): void
}>()

/** Anonymous guests can't become hosts: hosting takes an account. */
const otherParticipants = computed(() => props.participants.filter(({ role }) => role === 'guest'))

const chosenHostId = ref<User['id']>()

/**
 * Falls back to the first guest when nothing valid is chosen, as when the choice has since left: leaving
 * without a new host would end the Jam for everyone.
 */
const newHostId = computed({
  get: () => otherParticipants.value.find(({ id }) => id === chosenHostId.value)?.id ?? otherParticipants.value[0]?.id,
  set: id => (chosenHostId.value = id),
})
</script>
