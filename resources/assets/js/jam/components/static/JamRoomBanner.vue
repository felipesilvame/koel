<template>
  <section class="flex items-center gap-4" data-testid="jam-room-banner">
    <img v-if="logo" :src="logo" alt="" class="size-16 shrink-0 rounded-md object-contain" />

    <div class="min-w-0 space-y-1">
      <h2 class="text-2xl text-k-fg break-words">{{ name }}</h2>
      <p v-if="description" class="text-k-fg-70 break-words">{{ description }}</p>
    </div>
  </section>
</template>

<script lang="ts" setup>
defineProps<{ name: string; description: string | null; logo: string | null }>()
</script>
