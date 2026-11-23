import { beforeAll, describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { Action, Filter } from '@/config/hooks'
import { applyFilters, doAction } from '@/hooks'
import { commonStore } from '@/stores/commonStore'
import { playableStore } from '@/stores/playableStore'
import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'
import { makeSongAudioFeatures } from '@/audio-features/__tests__/fixtures'
import { registerAudioFeatures } from './registerAudioFeatures'

describe('registerAudioFeatures', () => {
  const h = createHarness({
    beforeEach: () => {
      commonStore.state.uses_audio_features = true
    },
  })

  beforeAll(() => registerAudioFeatures())

  const makeEcho = () => {
    const listen = vi.fn()

    return { listen, private: vi.fn(() => ({ listen })) }
  }

  it.each([true, false])('adds its side sheet tab when enabled (%s)', enabled => {
    commonStore.state.uses_audio_features = enabled

    const tabs = applyFilters<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, [])

    expect(tabs.some(({ name }) => name === 'AudioFeatures')).toBe(enabled)
  })

  it('updates loaded songs as they are analyzed', () => {
    const [song] = playableStore.syncWithVault(h.factory('song').make()) as Song[]
    const echo = makeEcho()

    doAction(Action.BROADCASTS_SUBSCRIBED, echo)

    const [event, onAnalyzed] = echo.listen.mock.calls[0]
    expect(echo.private).toHaveBeenCalledWith('audio-features')
    expect(event).toBe('.song.audio-features-analyzed')

    onAnalyzed(makeSongAudioFeatures(song))
    expect(song.audio_features?.tempo).toBe(115.98)
  })

  it('does not listen when disabled', () => {
    commonStore.state.uses_audio_features = false
    const echo = makeEcho()

    doAction(Action.BROADCASTS_SUBSCRIBED, echo)

    expect(echo.private).not.toHaveBeenCalled()
  })
})
