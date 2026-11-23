<template>
  <Btn :disabled="loading" size="small" variant="neutral" @click.prevent="edit">
    {{ t('features.jam.static.edit_room') }}
  </Btn>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { t } from '@/i18n'
import { defineAsyncComponent } from '@/utils/helpers'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useModal } from '@/composables/useModal'
import { staticJamApi } from '@/jam/services/staticJamApi'
import type { StaticJam } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'

const EditStaticJamForm = defineAsyncComponent(() => import('@/jam/components/static/EditStaticJamForm.vue'))

const props = defineProps<{ code: StaticJam['code'] }>()

const { openModal } = useModal()
const { handleHttpError } = useErrorHandler('dialog')

const loading = ref(false)

const edit = async () => {
  loading.value = true

  try {
    openModal<'EDIT_STATIC_JAM_FORM'>(EditStaticJamForm, { staticJam: await staticJamApi.fetchOne(props.code) })
  } catch (error: unknown) {
    handleHttpError(error)
  } finally {
    loading.value = false
  }
}
</script>
