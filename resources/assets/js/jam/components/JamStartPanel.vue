<template>
  <div class="grid gap-10 @3xl:grid-cols-2 p-6">
    <JamCreateForm />
    <JamJoinForm :key="code" :code />
    <StaticJamManager v-if="staticJamStore.canManage" class="@3xl:col-span-2" />
  </div>
</template>

<script lang="ts" setup>
import { defineAsyncComponent } from '@/utils/helpers'
import { staticJamStore } from '@/jam/stores/staticJamStore'

import JamCreateForm from '@/jam/components/JamCreateForm.vue'
import JamJoinForm from '@/jam/components/JamJoinForm.vue'

const StaticJamManager = defineAsyncComponent(() => import('@/jam/components/static/StaticJamManager.vue'))

withDefaults(defineProps<{ code?: string }>(), { code: '' })
</script>
