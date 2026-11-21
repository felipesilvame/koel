<template>
  <div class="grid gap-10 @3xl:grid-cols-2 p-6">
    <JamCreateForm />
    <JamJoinForm :key="code" :code />
  </div>
</template>

<script lang="ts" setup>
import JamCreateForm from '@/jam/components/JamCreateForm.vue'
import JamJoinForm from '@/jam/components/JamJoinForm.vue'

withDefaults(defineProps<{ code?: string }>(), { code: '' })
</script>
