import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { http } from '@/services/http'
import { preferenceStore } from '@/stores/preferenceStore'
import { themeStore } from '@/stores/themeStore'
import { makeJamRoom, makeJamSession } from '@/jam/__tests__/fixtures'
import { roomTheme } from '@/jam/services/roomTheme'
import { jamStore } from '@/jam/stores/jamStore'

describe('roomTheme', () => {
  const h = createHarness({
    beforeEach: () => {
      roomTheme.restore()
      jamStore.reset()
      h.actingAsUser()
      preferenceStore.state.theme = 'oak'
      themeStore.setTheme('oak')
    },
    afterEach: () => document.documentElement.removeAttribute('data-theme'),
  })

  const shownTheme = () => document.documentElement.getAttribute('data-theme')

  const enterRoomWithTheme = (theme: Theme['id'] | null) =>
    (jamStore.state.session = makeJamSession({ static_jam: makeJamRoom({ theme }) }))

  it("shows the room's theme until the Jam is left, without saving it", async () => {
    const patchMock = h.mock(http, 'patch')
    const stop = roomTheme.follow()

    enterRoomWithTheme('violet')
    await h.tick()

    expect(shownTheme()).toBe('violet')
    expect(roomTheme.personalThemeId).toBe('oak')

    jamStore.reset()
    await h.tick()

    expect(shownTheme()).toBe('oak')
    expect(preferenceStore.state.theme).toBe('oak')
    expect(patchMock).not.toHaveBeenCalled()
    stop()
  })

  it('follows a change of theme while in the room', async () => {
    const stop = roomTheme.follow()

    enterRoomWithTheme('violet')
    await h.tick()
    enterRoomWithTheme('slate')
    await h.tick()

    expect(shownTheme()).toBe('slate')
    expect(roomTheme.personalThemeId).toBe('oak')

    enterRoomWithTheme(null)
    await h.tick()

    expect(shownTheme()).toBe('oak')
    stop()
  })

  it('keeps a theme that was picked while in the room', () => {
    const patchMock = h.mock(http, 'patch')

    roomTheme.apply('violet')
    themeStore.setTheme('slate')
    roomTheme.restore()

    expect(shownTheme()).toBe('slate')
    expect(patchMock).toHaveBeenCalledWith('me/preferences', { key: 'theme', value: 'slate' })
  })

  it('ignores a theme it does not know', () => {
    roomTheme.apply('no-such-theme')

    expect(shownTheme()).toBe('oak')
  })
})
