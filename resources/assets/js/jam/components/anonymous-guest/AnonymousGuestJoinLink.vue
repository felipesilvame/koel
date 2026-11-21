<template>
  <a
    :href="url('jam.join')"
    class="opacity-70 hover:opacity-100 flex items-center gap-2 p-2 border border-k-fg-20 rounded-sm text-[.95rem]"
  >
    <UsersIcon :size="16" />
    Join a Jam as a guest
  </a>
</template>

<script lang="ts" setup>
import { UsersIcon } from 'lucide-vue-next'
import { useRouter } from '@/composables/useRouter'

const { url } = useRouter()
</script>
