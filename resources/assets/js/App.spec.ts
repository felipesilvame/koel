import { waitFor } from '@testing-library/vue'
import { defineComponent, onMounted } from 'vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { addToHookSlot, removeFilter } from '@/hooks'
import { authService } from '@/services/authService'
import App from './App.vue'

vi.mock('@/components/utils/AppInitializer.vue', async () => {
  const { defineComponent: defineMockComponent, onMounted: onMockMounted } = await import('vue')

  return {
    default: defineMockComponent({
      emits: ['success'],
      setup: (_props, { emit }) => {
        onMockMounted(() => emit('success'))

        return () => null
      },
    }),
  }
})

vi.mock('@/components/layout/main-wrapper/index.vue', async () => {
  const { defineComponent: defineMockComponent } = await import('vue')

  return {
    default: defineMockComponent({
      setup:
        (_props, { slots }) =>
        () =>
          slots.footer?.(),
    }),
  }
})

vi.mock('@/components/layout/app-footer/index.vue', async () => {
  const { defineComponent: defineMockComponent } = await import('vue')

  return { default: defineMockComponent({ setup: () => () => null }) }
})

describe('App.vue', () => {
  const h = createHarness()

  it('has the audio element in place when the app.top hook slot mounts, before the main wrapper loads', async () => {
    let audioElementWhenTopMounted: HTMLMediaElement | null | undefined

    const AudioElementProbe = defineComponent({
      setup: () => {
        onMounted(() => (audioElementWhenTopMounted = document.querySelector<HTMLMediaElement>('#audio-player')))

        return () => null
      },
    })

    const probeHandle = addToHookSlot('app.top', AudioElementProbe)
    h.mock(authService, 'hasApiToken').mockReturnValue(true)

    try {
      h.render(App)

      await waitFor(() => expect(audioElementWhenTopMounted).not.toBeUndefined())
      expect(audioElementWhenTopMounted).toBeInstanceOf(HTMLAudioElement)
    } finally {
      removeFilter(probeHandle)
    }
  })
})
