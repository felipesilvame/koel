<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader :disabled="loading" :layout="playables.length ? 'expanded' : 'collapsed'">
        <i18n-t keypath="library.search.results_for" scope="global">
          <template #query>
            <span class="font-thin">{{ q }}</span>
          </template>
        </i18n-t>

        <template #thumbnail>
          <ThumbnailStack :thumbnails="thumbnails" />
        </template>

        <template v-if="playables.length" #meta>
          <span>{{ tc('common.counts.items', playables.length) }}</span>
          <span>{{ duration }}</span>
        </template>

        <template #controls>
          <PlayableListControls
            v-if="playables.length"
            :config
            @filter="applyFilter"
            @play-all="playAll"
            @play-selected="playSelected"
          />
        </template>
      </ScreenHeader>
    </template>

    <PlayableListSkeleton
      v-if="loading"
      class="-m-6"
      role="status"
      aria-busy="true"
      :aria-label="t('common.loading')"
    />
    <PlayableList v-else ref="playableList" class="-m-6" @press:enter="onPressEnter" />
  </ScreenBase>
</template>

<script lang="ts" setup>
import { onMounted, ref, toRef } from 'vue'
import { t, tc } from '@/i18n'
import { searchStore } from '@/stores/searchStore'
import { usePlayableList } from '@/composables/usePlayableList'
import { usePlayableListControls } from '@/composables/usePlayableListControls'
import { useRouter } from '@/composables/useRouter'
import { usePageTitle } from '@/composables/usePageTitle'

import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import PlayableListSkeleton from '@/components/playable/playable-list/PlayableListSkeleton.vue'
import ScreenBase from '@/components/screens/ScreenBase.vue'

const { getRouteParam } = useRouter()
const q = ref('')

const {
  PlayableList,
  ThumbnailStack,
  playables,
  playableList,
  thumbnails,
  duration,
  onPressEnter,
  playAll,
  playSelected,
  applyFilter,
} = usePlayableList(toRef(searchStore.state, 'playables'), { type: 'Search.Playables' })

const { PlayableListControls, config } = usePlayableListControls('Search.Playables')

usePageTitle().useScreenTitle('Search.Playables', () => q.value)
const loading = ref(false)

searchStore.resetPlayableResultState()

onMounted(async () => {
  q.value = getRouteParam('q') || ''
  if (!q.value) {
    return
  }

  loading.value = true
  await searchStore.playableSearch(q.value)
  loading.value = false
})
</script>
