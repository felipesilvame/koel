import { describe, expect, it, vi } from 'vite-plus/test'
import { fireEvent, screen } from '@testing-library/vue'
import { nextTick } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { socketService } from '@/services/socketService'
import { volumeManager } from '@/services/volumeManager'
import { defaultPreferences, preferenceStore } from '@/stores/preferenceStore'
import Component from './VolumeSlider.vue'

describe('volumeSlider.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      vi.useFakeTimers()
      preferenceStore.volume = 5
    },
  })

  it('mutes and unmutes', async () => {
    h.render(Component)
    expect(volumeManager.volume.value).toEqual(5)

    await h.user.click(screen.getByText('Mute').closest('button')!)
    expect(volumeManager.volume.value).toEqual(0)

    await h.user.click(screen.getByText('Unmute').closest('button')!)
    expect(volumeManager.volume.value).toEqual(5)
  })

  it('applies the saved volume when preferences load after it appears', async () => {
    preferenceStore.initialized.value = false
    h.render(Component)

    preferenceStore.init({ ...defaultPreferences, volume: 3 })
    await nextTick()

    expect(volumeManager.volume.value).toBe(3)
  })

  it('sets and broadcasts volume', async () => {
    const broadcastMock = h.mock(socketService, 'broadcast')
    h.render(Component)

    await fireEvent.update(screen.getByRole('slider'), '4.2')
    vi.runAllTimers()

    expect(volumeManager.volume.value).toBe(4.2)
    expect(broadcastMock).toHaveBeenCalledWith('SOCKET_VOLUME_CHANGED', 4.2)
  })
})
