import { useFullscreen } from '@vueuse/core'
import type { Ref } from 'vue'
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { eventBus } from '@/utils/eventBus'
import { requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { useRouter } from '@/composables/useRouter'

/** Opens, closes and puts into fullscreen the full player that a footer renders. */
export const useFullPlayer = (fullPlayer: Readonly<Ref<{ $el: HTMLElement } | null>>) => {
  const currentStreamable = requireInjection(CurrentStreamableKey, ref())
  const fullPlayerElement = computed<HTMLElement | undefined>(() => fullPlayer.value?.$el)
  const expanded = ref(false)
  const nextPlayable = ref<Playable | null>(null)

  const { isFullscreen, toggle: toggleFullscreen, exit: exitFullscreen } = useFullscreen(fullPlayerElement)
  const { onRouteChanged } = useRouter()

  const expand = () => {
    if (!currentStreamable.value) {
      return
    }

    expanded.value = true
  }

  const collapse = async () => {
    if (isFullscreen.value) {
      await exitFullscreen()
    }

    expanded.value = false
  }

  const toggleFullscreenPlayer = async () => {
    if (!currentStreamable.value) {
      return
    }

    expanded.value = true
    await nextTick()
    await toggleFullscreen()
  }

  const rememberNextPlayable = (next: Playable | null) => {
    nextPlayable.value = next
  }

  onRouteChanged(collapse)

  eventBus.on('FULLSCREEN_TOGGLE', toggleFullscreenPlayer).on('UP_NEXT', rememberNextPlayable)

  onBeforeUnmount(() => eventBus.off('FULLSCREEN_TOGGLE', toggleFullscreenPlayer).off('UP_NEXT', rememberNextPlayable))

  return { expanded, isFullscreen, nextPlayable, expand, collapse }
}
