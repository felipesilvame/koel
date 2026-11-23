<template>
  <section class="flex flex-col gap-5">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <h2 class="text-xl text-k-fg">{{ t('features.jam.static.title') }}</h2>
        <p class="text-k-fg-70">{{ t('features.jam.static.intro') }}</p>
      </div>

      <div v-if="staticJamStore.canCreate" class="flex items-center gap-4">
        <span class="text-k-fg-70 tabular-nums" data-testid="static-jam-quota">{{ quota }}</span>
        <Btn :disabled="staticJamStore.quotaUsedUp" size="small" variant="success" @click.prevent="create">
          {{ t('features.jam.static.new') }}
        </Btn>
      </div>
    </header>

    <p v-if="!staticJamStore.canCreate" class="text-k-fg-70">{{ t('features.jam.static.revoked') }}</p>
    <p v-else-if="staticJamStore.quotaUsedUp" class="text-k-fg-70">{{ t('features.jam.static.quota_used_up') }}</p>

    <ul v-if="staticJams.length" class="flex flex-col gap-3">
      <StaticJamListItem v-for="staticJam in staticJams" :key="staticJam.id" :static-jam />
    </ul>
    <p v-else class="text-k-fg-50">{{ t('features.jam.static.none') }}</p>
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted } from 'vue'
import { t } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { defineAsyncComponent } from '@/utils/helpers'
import { logger } from '@/utils/logger'
import { useModal } from '@/composables/useModal'
import { staticJamStore } from '@/jam/stores/staticJamStore'

import Btn from '@/components/ui/form/Btn.vue'
import StaticJamListItem from '@/jam/components/static/StaticJamListItem.vue'

const CreateStaticJamForm = defineAsyncComponent(() => import('@/jam/components/static/CreateStaticJamForm.vue'))

const { openModal } = useModal()

const staticJams = computed(() => staticJamStore.state.own)

const quota = computed(() =>
  staticJamStore.max === null
    ? t('features.jam.static.quota_unlimited', { used: formatNumber(staticJamStore.used) })
    : t('features.jam.static.quota', {
        used: formatNumber(staticJamStore.used),
        max: formatNumber(staticJamStore.max),
      }),
)

const create = () => openModal<'CREATE_STATIC_JAM_FORM'>(CreateStaticJamForm, { choosesOwner: false })

/** How many people are in each room, and what an admin allows, can have changed meanwhile. */
onMounted(() => staticJamStore.fetchOwn().catch(logger.error))
</script>
