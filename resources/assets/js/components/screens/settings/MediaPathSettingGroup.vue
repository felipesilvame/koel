<template>
  <form @submit.prevent="confirmThenSave">
    <SettingGroup>
      <FormRow>
        <template #help>
          <span id="mediaPathHelp">
            <i18n-t keypath="settings.media_path.help" scope="global">
              <template #absolute>
                <em>{{ t('settings.media_path.absolute') }}</em>
              </template>
            </i18n-t>
            <br />
            {{ t('settings.media_path.patience') }}
          </span>
        </template>

        <TextInput
          v-model="mediaPath"
          aria-describedby="mediaPathHelp"
          class="md:w-2/3"
          name="media_path"
          :placeholder="t('settings.media_path.placeholder')"
        />
      </FormRow>

      <template #footer>
        <Btn :disabled="scanning" data-testid="submit" type="submit">{{ t('settings.media_path.save_and_scan') }}</Btn>
      </template>
    </SettingGroup>
  </form>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { settingStore } from '@/stores/settingStore'
import { useRouter } from '@/composables/useRouter'
import { useDialogBox } from '@/composables/useDialogBox'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { getHttpErrorMessage } from '@/composables/useErrorHandler'
import { logger } from '@/utils/logger'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const { toastPromise } = useMessageToaster()
const { showConfirmDialog } = useDialogBox()
const { go, url } = useRouter()

const mediaPath = ref(settingStore.state.media_path)
const originalMediaPath = mediaPath.value
const scanning = ref(false)

const shouldWarn = computed(() => {
  // Warn the user if the media path is not empty and about to change.
  if (!originalMediaPath || !mediaPath.value) {
    return false
  }

  return originalMediaPath !== mediaPath.value.trim()
})

const save = async () => {
  scanning.value = true
  const updating = settingStore.updateMediaPath(mediaPath.value!)
  toastPromise(updating, {
    loading: t('settings.media_path.scanning'),
    success: t('settings.media_path.saved'),
    error: getHttpErrorMessage,
  })

  try {
    await updating
    // Make sure we're back to home first.
    go(url('home'), true)
  } catch (error: unknown) {
    logger.error(error)
  } finally {
    scanning.value = false
  }
}

const confirmThenSave = async () => {
  if (shouldWarn.value) {
    ;(await showConfirmDialog(t('settings.media_path.confirm_change'), t('common.actions.confirm'))) && (await save())
  } else {
    await save()
  }
}
</script>
