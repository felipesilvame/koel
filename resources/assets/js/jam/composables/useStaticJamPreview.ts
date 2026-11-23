import { ref, watch } from 'vue'
import { logger } from '@/utils/logger'
import { useJamInvite } from '@/jam/composables/useJamInvite'
import { staticJamApi } from '@/jam/services/staticJamApi'
import type { StaticJamPreview } from '@/jam/types'

/**
 * The room of the static Jam whose link is open. Null for any other link, and for a room that is unknown or closed.
 */
export const useStaticJamPreview = () => {
  const { code, isStatic } = useJamInvite()
  const preview = ref<StaticJamPreview | null>(null)

  const fetchPreview = async () => {
    preview.value = null

    if (!isStatic.value || !code.value) {
      return
    }

    try {
      preview.value = await staticJamApi.fetchPreview(code.value)
    } catch (error: unknown) {
      logger.warn(error)
    }
  }

  watch([isStatic, code], fetchPreview, { immediate: true })

  return { preview }
}
