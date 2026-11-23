<template>
  <section class="flex flex-col gap-5">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <p class="text-k-fg-70">{{ t('features.jam.static.admin_intro') }}</p>
      <Btn size="small" variant="success" @click.prevent="create">{{ t('features.jam.static.new') }}</Btn>
    </header>

    <ul v-if="staticJams.length" class="flex flex-col gap-3">
      <StaticJamListItem v-for="staticJam in staticJams" :key="staticJam.id" :static-jam shows-owner />
    </ul>
    <p v-else-if="!loading" class="text-k-fg-50">{{ t('features.jam.static.none') }}</p>
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { t } from '@/i18n'
import { defineAsyncComponent } from '@/utils/helpers'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useModal } from '@/composables/useModal'
import { staticJamStore } from '@/jam/stores/staticJamStore'

import Btn from '@/components/ui/form/Btn.vue'
import StaticJamListItem from '@/jam/components/static/StaticJamListItem.vue'

const CreateStaticJamForm = defineAsyncComponent(() => import('@/jam/components/static/CreateStaticJamForm.vue'))

const { openModal } = useModal()
const { handleHttpError } = useErrorHandler()

const loading = ref(true)
const staticJams = computed(() => staticJamStore.state.all)

const create = () => openModal<'CREATE_STATIC_JAM_FORM'>(CreateStaticJamForm, { choosesOwner: true })

onMounted(async () => {
  try {
    await staticJamStore.fetchAll()
  } catch (error: unknown) {
    handleHttpError(error)
  } finally {
    loading.value = false
  }
})
</script>
