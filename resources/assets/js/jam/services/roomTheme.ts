import { watch } from 'vue'
import { preferenceStore } from '@/stores/preferenceStore'
import { themeStore } from '@/stores/themeStore'
import { jamStore } from '@/jam/stores/jamStore'

let personalThemeId: Theme['id'] | null = null
let roomThemeId: Theme['id'] | null = null

const isShowingRoomTheme = () => roomThemeId !== null && preferenceStore.state.theme === roomThemeId

/**
 * The preference is changed in memory first, so that `setTheme()` finds nothing to save.
 */
const showWithoutSaving = (themeId: Theme['id']) => {
  preferenceStore.state.theme = themeId
  themeStore.setTheme(themeId)
}

/**
 * Shows a static Jam's theme on this device while its room is open, without making it the user's own.
 */
export const roomTheme = {
  /** The theme the room's one stands in for, if it does. */
  get personalThemeId() {
    return isShowingRoomTheme() ? personalThemeId : null
  },

  apply(themeId: Theme['id']) {
    if (!themeStore.isValidTheme(themeId)) {
      return
    }

    if (!isShowingRoomTheme()) {
      personalThemeId = themeStore.getCurrentTheme().id
    }

    roomThemeId = themeId
    showWithoutSaving(themeId)
  },

  /**
   * Someone who picked another theme meanwhile keeps it.
   */
  restore() {
    const themeToRestore = this.personalThemeId

    personalThemeId = null
    roomThemeId = null

    if (themeToRestore) {
      showWithoutSaving(themeToRestore)
    }
  },

  follow() {
    return watch(
      () => jamStore.state.session?.static_jam?.theme ?? null,
      themeId => (themeId ? this.apply(themeId) : this.restore()),
    )
  },
}
