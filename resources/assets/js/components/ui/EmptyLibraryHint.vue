<template>
  <span v-if="libraryNeedsSetup || canUploadIntoLibrary" class="secondary block">
    <template v-if="libraryNeedsSetup">{{ t('library.empty_hint.setup') }}</template>
    <i18n-t v-else keypath="library.empty_hint.upload" scope="global">
      <template #link>
        <a :href="url('upload')" class="inline">{{ t('library.empty_hint.upload_link') }}</a>
      </template>
    </i18n-t>
  </span>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { usePolicies } from '@/composables/usePolicies'
import { useRouter } from '@/composables/useRouter'
import { useUpload } from '@/composables/useUpload'

const { currentUserCan } = usePolicies()
const { url } = useRouter()
const { allowsUpload, mediaPathSetUp } = useUpload()

const libraryNeedsSetup = computed(() => !mediaPathSetUp.value && currentUserCan.manageSettings())
const canUploadIntoLibrary = computed(() => mediaPathSetUp.value && allowsUpload.value)
</script>
