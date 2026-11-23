<template>
  <p v-if="isUserAdmin" class="text-k-fg-70">{{ t('features.jam.static.permission.admin') }}</p>

  <fieldset v-else-if="quota" class="flex flex-col gap-3" data-testid="static-jam-quota-fields">
    <legend class="text-k-fg mb-3">{{ t('features.jam.static.title') }}</legend>

    <label class="flex items-center gap-2">
      <CheckBox v-model="canCreate" name="can_create_static_jams" />
      <span>{{ t('features.jam.static.permission.allow') }}</span>
    </label>

    <FormRow v-if="canCreate">
      <template #label>{{ t('features.jam.static.permission.max') }}</template>
      <TextInput v-model="max" class="w-24!" max="1000" min="0" name="max_static_jams" required type="number" />
      <template #help>{{ t('features.jam.static.permission.used', { used: formatNumber(quota.used) }) }}</template>
    </FormRow>
  </fieldset>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { t } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { logger } from '@/utils/logger'
import { staticJamApi } from '@/jam/services/staticJamApi'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import type { StaticJamQuota } from '@/jam/types'

import CheckBox from '@/components/ui/form/CheckBox.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const props = defineProps<{
  user: User
  /** Has the user's form run a save of its own along with the form's */
  registerSave: (save: () => Promise<unknown>) => void
}>()

const quota = ref<StaticJamQuota | null>(null)
const canCreate = ref(false)
const max = ref(1)

const isUserAdmin = computed(() => staticJamStore.isAdmin && props.user.role === 'admin')

const saveQuota = async () => {
  const unchanged =
    quota.value?.can_create_static_jams === canCreate.value && quota.value.max_static_jams === Number(max.value)

  if (!quota.value || unchanged) {
    return
  }

  quota.value = await staticJamApi.updateQuota(props.user, {
    can_create_static_jams: canCreate.value,
    max_static_jams: Number(max.value),
  })
}

props.registerSave(saveQuota)

onMounted(async () => {
  if (!staticJamStore.isAdmin || isUserAdmin.value) {
    return
  }

  try {
    quota.value = await staticJamApi.fetchQuota(props.user)
    canCreate.value = quota.value.can_create_static_jams
    max.value = quota.value.max_static_jams ?? 1
  } catch (error: unknown) {
    logger.error(error)
  }
})
</script>
