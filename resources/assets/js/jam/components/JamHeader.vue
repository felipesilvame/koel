<template>
  <ScreenHeader :layout="room ? 'expanded' : 'collapsed'">
    {{ session?.name ?? 'Jam' }}

    <template v-if="room?.logo" #thumbnail>
      <img :src="room.logo" alt="" class="w-full aspect-square object-contain" data-testid="room-logo" />
    </template>

    <template #meta>
      <span v-if="room?.description">{{ room.description }}</span>
      <slot />
    </template>
  </ScreenHeader>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { JamSession } from '@/jam/types'

import ScreenHeader from '@/components/ui/ScreenHeader.vue'

const props = defineProps<{ session: JamSession | null }>()

/** A static Jam's room wears its own branding. */
const room = computed(() => props.session?.static_jam)
</script>
