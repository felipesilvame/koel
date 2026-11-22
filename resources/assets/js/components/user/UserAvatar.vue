<template>
  <img
    :alt="t('settings.users.avatar_of', { name: user.name })"
    :src="user.avatar"
    class="object-cover rounded-full aspect-square bg-k-bg"
    @error="user.avatar = defaultCover"
  />
</template>

<script lang="ts" setup>
import { toRefs } from 'vue'
import { t } from '@/i18n'
import { useBranding } from '@/composables/useBranding'

const props = defineProps<{ user: Pick<User, 'name' | 'avatar'> }>()
const { user } = toRefs(props)

const { cover: defaultCover } = useBranding()
</script>
