<template>
  <FormRow>
    <template #label>{{ t('features.jam.static.owner') }}</template>
    <SelectBox v-model="model" :aria-label="t('features.jam.static.owner')">
      <option v-for="user in users" :key="user.id" :value="user.id">{{ user.name }}</option>
    </SelectBox>
  </FormRow>
</template>

<script lang="ts" setup>
import { sortBy } from 'lodash-es'
import { computed, onMounted } from 'vue'
import { t } from '@/i18n'
import { userStore } from '@/stores/userStore'
import { logger } from '@/utils/logger'

import FormRow from '@/components/ui/form/FormRow.vue'
import SelectBox from '@/components/ui/form/SelectBox.vue'

const model = defineModel<User['id']>()

const users = computed(() =>
  sortBy(
    userStore.state.users.filter(({ is_prospect }) => !is_prospect),
    'name',
  ),
)

onMounted(() => userStore.fetch().catch(logger.error))
</script>
