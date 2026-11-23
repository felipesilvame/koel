import { computed } from 'vue'
import { useRouter } from '@/composables/useRouter'
import { jamInviteLink } from '@/jam/utils/inviteLink'

/**
 * The invite link the user followed, if the current page is one.
 */
export const useJamInvite = () => {
  const { getCurrentRoute, getRouteParam } = useRouter()

  const isStatic = computed(() => getCurrentRoute()?.name === 'jam.static')

  const code = computed(() => {
    const codeInLink = getRouteParam<string | undefined>('code')

    return isStatic.value ? codeInLink?.toLowerCase() : codeInLink?.toUpperCase()
  })

  const link = computed(() => (code.value ? jamInviteLink(code.value, isStatic.value) : null))

  return {
    code,
    isStatic,
    link,
  }
}
