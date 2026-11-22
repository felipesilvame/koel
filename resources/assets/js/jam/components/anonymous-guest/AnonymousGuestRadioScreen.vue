<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ t('features.jam.guest.radio') }}
        <template #meta>
          <span>{{ t('features.jam.guest.radio_intro') }}</span>
        </template>
      </ScreenHeader>
    </template>

    <ScreenHeaderScrollBox v-if="loading || stations.length" class="-m-6 flex-1">
      <GridListView data-testid="anonymous-guest-radio-stations">
        <div v-if="loading" aria-busy="true" :aria-label="t('common.loading')" class="contents" role="status">
          <AlbumCardSkeleton v-for="i in 6" :key="i" layout="full" />
        </div>
        <AnonymousGuestRadioStationCard v-for="station in stations" v-else :key="station.id" :station />
      </GridListView>
    </ScreenHeaderScrollBox>

    <ScreenEmptyState v-else>
      <template #icon>
        <RadioIcon :size="96" />
      </template>
      {{ t('features.jam.guest.no_stations') }}
    </ScreenEmptyState>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { RadioIcon } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'
import { t } from '@/i18n'
import { radioStationStore } from '@/stores/radioStationStore'
import { useErrorHandler } from '@/composables/useErrorHandler'

import AlbumCardSkeleton from '@/components/ui/album-artist/ArtistAlbumCardSkeleton.vue'
import GridListView from '@/components/ui/GridListView.vue'
import ScreenBase from '@/components/screens/ScreenBase.vue'
import ScreenEmptyState from '@/components/ui/ScreenEmptyState.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import ScreenHeaderScrollBox from '@/components/ui/ScreenHeaderScrollBox.vue'
import AnonymousGuestRadioStationCard from '@/jam/components/anonymous-guest/AnonymousGuestRadioStationCard.vue'

const { handleHttpError } = useErrorHandler()

const loading = ref(true)
const stations = ref<RadioStation[]>([])

onMounted(async () => {
  try {
    stations.value = await radioStationStore.fetchAll()
  } catch (error: unknown) {
    handleHttpError(error)
  } finally {
    loading.value = false
  }
})
</script>
