<template>
  <section class="flex flex-col gap-2">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">
      {{ t('features.jam.participants.title', { online: onlineCount, total: participants.length }) }}
    </h3>

    <ul class="divide-y divide-k-fg-5">
      <JamParticipantListItem
        v-for="participant in participants"
        :key="participant.id"
        :manageable
        :online="onlineIds.includes(participant.id)"
        :participant
      />
    </ul>
  </section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import type { JamParticipant } from '@/jam/types'

import JamParticipantListItem from '@/jam/components/JamParticipantListItem.vue'

const props = defineProps<{ participants: JamParticipant[]; onlineIds: User['id'][]; manageable: boolean }>()

const onlineCount = computed(() => props.participants.filter(({ id }) => props.onlineIds.includes(id)).length)
</script>
