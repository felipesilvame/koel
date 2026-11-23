<template>
  <form class="md:w-[760px] min-w-full" name="edit-static-jam" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('features.jam.static.edit') }}</h1>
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
        code-required
      >
        <label v-if="staticJamStore.isAdmin" class="flex items-center gap-2">
          <CheckBox v-model="data.is_active" name="is_active" />
          <span>{{ t('features.jam.static.active') }}</span>
        </label>
      </StaticJamFields>
    </main>

    <footer>
      <Btn :disabled="loading" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { pick } from 'lodash-es'
import { t } from '@/i18n'
import { useForm } from '@/composables/useForm'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import { toStaticJamPayload } from '@/jam/utils/staticJamPayload'
import type { StaticJam, StaticJamFormData } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'
import CheckBox from '@/components/ui/form/CheckBox.vue'
import StaticJamFields from '@/jam/components/static/StaticJamFields.vue'

const props = defineProps<{ staticJam: StaticJam }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { staticJam } = props

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<StaticJamFormData & Pick<StaticJam, 'is_active'>>({
  initialValues: {
    ...pick(staticJam, 'name', 'code', 'theme', 'logo', 'og_image', 'is_active'),
    description: staticJam.description ?? '',
    settings: { ...staticJam.settings },
  },
  validator: ({ name }) => Boolean(name.trim()),
  toast: {
    loading: t('common.saving'),
    success: t('features.jam.static.saved'),
  },
  onSubmit: async formData =>
    await staticJamStore.update(staticJam, {
      ...toStaticJamPayload(formData, staticJam),
      ...(staticJamStore.isAdmin ? { is_active: formData.is_active } : {}),
    }),
  onSuccess: close,
  onClose: close,
})
</script>
