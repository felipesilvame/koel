<template>
  <div class="grid gap-10 @3xl:grid-cols-2 p-6">
    <JamRoomBanner
      v-if="room"
      :description="room.description"
      :logo="room.logo"
      :name="room.name"
      class="@3xl:col-span-2"
    />
    <JamCreateForm />
    <JamJoinForm :key="code" :code />
    <StaticJamManager v-if="staticJamStore.canManage" class="@3xl:col-span-2" />
  </div>
</template>

<script lang="ts" setup>
import { defineAsyncComponent } from '@/utils/helpers'
import { useStaticJamPreview } from '@/jam/composables/useStaticJamPreview'
import { staticJamStore } from '@/jam/stores/staticJamStore'

import JamCreateForm from '@/jam/components/JamCreateForm.vue'
import JamJoinForm from '@/jam/components/JamJoinForm.vue'
import JamRoomBanner from '@/jam/components/static/JamRoomBanner.vue'

const StaticJamManager = defineAsyncComponent(() => import('@/jam/components/static/StaticJamManager.vue'))

const { preview: room } = useStaticJamPreview()

withDefaults(defineProps<{ code?: string }>(), { code: '' })
</script>
