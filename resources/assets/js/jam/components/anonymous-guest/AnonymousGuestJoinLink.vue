<template>
  <a
    :href="url('jam.join')"
    class="opacity-70 hover:opacity-100 flex items-center gap-2 p-2 border border-k-fg-20 rounded-sm text-[.95rem]"
  >
    <UsersIcon :size="16" />
    {{ t('features.jam.guest.join_link') }}
  </a>
</template>

<script lang="ts" setup>
import { UsersIcon } from 'lucide-vue-next'
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'

const { url } = useRouter()
</script>
