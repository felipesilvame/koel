import type { Component } from 'vue'
import type { Route } from '@/router'
import type { BasePlaybackService } from '@/services/BasePlaybackService'
import { Action, Filter } from '@/config/hooks'
import { addAction, addFilter, addToHookSlot } from '@/hooks'
import { defineAsyncComponent } from '@/utils/helpers'
import { jamPlayback, useJamPlaybackCommands } from '@/jam/services/jamPlayback'
import { jamPlaybackCommands, jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'
import { JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

import JamBootstrap from '@/jam/components/JamBootstrap.vue'
import JamSidebarLink from '@/jam/components/JamSidebarLink.vue'
import JamSyncIndicator from '@/jam/components/JamSyncIndicator.vue'
import JamTabIcon from '@/jam/components/JamTabIcon.vue'

const JamScreen = defineAsyncComponent(() => import('@/jam/components/JamScreen.vue'))
const JamSidePanel = defineAsyncComponent(() => import('@/jam/components/JamSidePanel.vue'))

const jamTab: SideSheetExtraTab = {
  name: 'Jam',
  label: 'Jam',
  icon: JamTabIcon,
  panel: JamSidePanel,
}

const jamRoutes: Route[] = [
  {
    name: 'jam',
    path: '/jam',
    screen: 'Jam',
    title: 'Jam',
  },
  {
    name: 'jam.join',
    path: '/jam/join/:code',
    screen: 'Jam',
    title: 'Join a Jam',
    constraints: {
      code: JAM_CODE_PATTERN,
    },
  },
]

const registerNavigation = () => {
  addFilter<Route[]>(Filter.ROUTES, routes => [...routes, ...jamRoutes])

  addFilter<Partial<Record<ScreenName, Component>>>(Filter.SCREENS, screens => ({ ...screens, Jam: JamScreen }))

  addToHookSlot('app.top', JamBootstrap)
  addToHookSlot('sidebar.footer', JamSidebarLink)
  addToHookSlot('footer.extra-controls', JamSyncIndicator)

  addFilter<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, tabs => [...tabs, jamTab])
}

/**
 * While in a Jam, the local player follows the Jam: what people ask of it goes to the Jam, the personal queue
 * isn't saved over, and the end of a song is the Jam's to act on, unless the guest has detached to listen alone.
 */
const registerPlaybackInterception = () => {
  useJamPlaybackCommands(jamPlaybackCommands)

  addFilter<BasePlaybackService>(Filter.PLAYBACK_SERVICE, (service, type: string) =>
    jamStore.active && type === 'queue' ? jamPlayback : service,
  )

  addFilter<boolean>(Filter.QUEUE_PERSISTENCE_ENABLED, enabled => enabled && !jamStore.active)

  addFilter<number>(Filter.CROSSFADE_DURATION, duration => (jamStore.active ? 0 : duration))

  addFilter<boolean>(Filter.TRACK_END_INTERCEPTED, (intercepted, playable?: Playable) => {
    if (!jamStore.active || jamStore.state.detached || !playable) {
      return intercepted
    }

    jamSession.reportEnded(playable)

    return true
  })

  addAction(Action.QUEUE_CHANGED, (playables: Playable[]) => jamSession.pushQueue(playables))
}

export const registerJam = () => {
  registerNavigation()
  registerPlaybackInterception()
}
