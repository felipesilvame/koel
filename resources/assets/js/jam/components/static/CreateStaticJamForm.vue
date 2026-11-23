<template>
  <form
    class="md:w-[760px] min-w-full"
    name="create-static-jam"
    @submit.prevent="handleSubmit"
    @keydown.esc="maybeClose"
  >
    <header>
      <h1>{{ t('features.jam.static.new') }}</h1>
    </header>

    <main class="max-h-[70vh] overflow-auto">
      <StaticJamFields
        v-model:code="data.code"
        v-model:description="data.description"
        v-model:logo="data.logo"
        v-model:name="data.name"
        v-model:og-image="data.og_image"
        v-model:settings="data.settings"
        v-model:theme="data.theme"
      >
        <StaticJamOwnerField v-if="choosesOwner" v-model="data.owner_id" />
      </StaticJamFields>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.create') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { userStore } from '@/stores/userStore'
import { useForm } from '@/composables/useForm'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import { emptyStaticJamFormData, toStaticJamPayload } from '@/jam/utils/staticJamPayload'
import type { StaticJam, StaticJamFormData } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import StaticJamFields from '@/jam/components/static/StaticJamFields.vue'
import StaticJamOwnerField from '@/jam/components/static/StaticJamOwnerField.vue'

const props = withDefaults(defineProps<{ choosesOwner?: boolean }>(), { choosesOwner: false })
const emit = defineEmits<{ (e: 'close'): void }>()

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<StaticJamFormData & { owner_id: User['id'] }>({
  initialValues: {
    ...emptyStaticJamFormData(),
    owner_id: userStore.current.id,
  },
  validator: ({ name }) => Boolean(name.trim()),
  toast: {
    loading: t('features.jam.static.creating'),
    success: ({ name }: StaticJam) => t('features.jam.static.created', { name }),
  },
  onSubmit: async formData =>
    await staticJamStore.store({
      ...toStaticJamPayload(formData),
      ...(props.choosesOwner ? { owner_id: formData.owner_id } : {}),
    }),
  onSuccess: close,
  onClose: close,
})
</script>
