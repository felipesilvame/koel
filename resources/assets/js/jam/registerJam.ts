import { RadioTowerIcon } from 'lucide-vue-next'
import type { Component } from 'vue'
import { t } from '@/i18n'
import type { Route } from '@/router'
import type { BasePlaybackService } from '@/services/BasePlaybackService'
import { Action, Filter } from '@/config/hooks'
import { addAction, addFilter, addToHookSlot } from '@/hooks'
import { preferenceStore } from '@/stores/preferenceStore'
import { defineAsyncComponent } from '@/utils/helpers'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { jamPlayback, useJamPlaybackCommands } from '@/jam/services/jamPlayback'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { anonymousGuestPlaybackCommands, jamPlaybackCommands, jamSession } from '@/jam/services/jamSession'
import { jamSongBuffer } from '@/jam/services/jamSongBuffer'
import { roomTheme } from '@/jam/services/roomTheme'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import { resolveAnonymousGuestLayout } from '@/jam/utils/anonymousGuestLayout'
import { JAM_CODE_PATTERN, STATIC_JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'
import { scopeEndpointToJam } from '@/jam/utils/jamScopedEndpoint'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'
import type { PreferenceRow } from '@/components/profile-preferences/PreferencesForm.vue'
import type { ProfileTab, SettingsTab } from '@/components/screens/SettingsScreen.vue'

import AnonymousGuestJoinLink from '@/jam/components/anonymous-guest/AnonymousGuestJoinLink.vue'
import AnonymousGuestLayout from '@/jam/components/anonymous-guest/AnonymousGuestLayout.vue'
import JamBootstrap from '@/jam/components/JamBootstrap.vue'
import JamSidebarLink from '@/jam/components/JamSidebarLink.vue'
import JamSyncIndicator from '@/jam/components/JamSyncIndicator.vue'
import JamTabIcon from '@/jam/components/JamTabIcon.vue'

const JamScreen = defineAsyncComponent(() => import('@/jam/components/JamScreen.vue'))
const JamSidePanel = defineAsyncComponent(() => import('@/jam/components/JamSidePanel.vue'))
const StaticJamAdminPanel = defineAsyncComponent(() => import('@/jam/components/static/StaticJamAdminPanel.vue'))
const StaticJamManager = defineAsyncComponent(() => import('@/jam/components/static/StaticJamManager.vue'))
const StaticJamQuotaFields = defineAsyncComponent(() => import('@/jam/components/static/StaticJamQuotaFields.vue'))

/** The preferences that mean something to someone who only listens. */
const ANONYMOUS_GUEST_PREFERENCES = [
  'locale',
  'show_now_playing_notification',
  'transcoding',
  'stream_lossless_when_supported',
  'normalize_volume',
]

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
    path: '/jam/join/:code?',
    screen: 'Jam',
    title: () => t('features.jam.join.title'),
    constraints: {
      code: JAM_CODE_PATTERN,
    },
  },
  {
    name: 'jam.static',
    path: '/jam/s/:code',
    screen: 'Jam',
    title: () => t('features.jam.join.title'),
    constraints: {
      code: STATIC_JAM_CODE_PATTERN,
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
  useJamPlaybackCommands(() => (jamStore.isAnonymousGuest ? anonymousGuestPlaybackCommands : jamPlaybackCommands))

  addFilter<BasePlaybackService>(Filter.PLAYBACK_SERVICE, (service, type: string) =>
    jamStore.active && type === 'queue' ? jamPlayback : service,
  )

  addFilter<boolean>(Filter.QUEUE_PERSISTENCE_ENABLED, enabled => enabled && !jamStore.active)

  addFilter<number>(Filter.CROSSFADE_DURATION, duration => (jamStore.active ? 0 : duration))

  addFilter<boolean>(Filter.PLAYBACK_SPEED_LOCKED, locked => locked || jamStore.active)

  addFilter<string | null>(
    Filter.BUFFERED_SOURCE_URL,
    (url, playable: Playable) => jamSongBuffer.urlFor(playable.id) ?? url,
  )

  addFilter<boolean>(Filter.TRACK_END_INTERCEPTED, (intercepted, playable?: Playable) => {
    if (!jamStore.active || jamStore.state.detached || !playable) {
      return intercepted
    }

    jamSession.reportEnded(playable)

    return true
  })

  addFilter<boolean>(Filter.PLAYBACK_ERROR_INTERCEPTED, (intercepted, playable?: Playable) => {
    if (!jamStore.active || jamStore.state.detached || !playable) {
      return intercepted
    }

    jamPlayer.sitOutUnplayableSong(playable)

    return true
  })

  addAction(Action.QUEUE_CHANGED, (playables: Playable[]) => jamSession.pushQueue(playables))
}

const anonymousGuestMenu = (items: ContextMenuAction[]) =>
  items.map(item => {
    if (item.id === 'profile') {
      return { ...item, label: () => t('features.jam.guest.preferences') }
    }

    if (item.id === 'logout') {
      return {
        id: 'leave-jam',
        label: () => t('features.jam.leave.leave'),
        action: () => anonymousGuestSession.leave(),
      }
    }

    return item
  })

/**
 * People without an account join from the login screen or an invite link, and get a limited interface of
 * their own. What Koel would ask its API for, the Jam answers for them, and their preferences stay local.
 */
const registerAnonymousGuests = () => {
  anonymousGuestStore.restore()

  addFilter<string>(Filter.APP_LAYOUT, (layout: string, route: Route | null) =>
    resolveAnonymousGuestLayout(layout, route),
  )

  addToHookSlot('app.layout', AnonymousGuestLayout)
  addToHookSlot('login-form.footer', AnonymousGuestJoinLink)

  addFilter<string>(Filter.API_ENDPOINT, (endpoint: string) => {
    const session = jamStore.state.session

    return jamStore.isAnonymousGuest && session ? scopeEndpointToJam(endpoint, session.id) : endpoint
  })

  addFilter<boolean>(Filter.PREFERENCE_UPDATE_INTERCEPTED, (intercepted: boolean) => {
    if (!anonymousGuestStore.active) {
      return intercepted
    }

    anonymousGuestStore.savePreferences({
      ...preferenceStore.state,
      theme: roomTheme.personalThemeId ?? preferenceStore.state.theme,
    })

    return true
  })

  addFilter<ContextMenuAction[]>(Filter.PROFILE_MENU_ITEMS, (items: ContextMenuAction[]) =>
    anonymousGuestStore.active ? anonymousGuestMenu(items) : items,
  )

  addFilter<PreferenceRow[]>(Filter.PREFERENCE_ROWS, (rows: PreferenceRow[]) =>
    anonymousGuestStore.active ? rows.filter(({ id }) => ANONYMOUS_GUEST_PREFERENCES.includes(id)) : rows,
  )
}

/**
 * Users manage their static Jams in their account settings once an admin lets them have any, or for as long as
 * they still have one. Admins manage everyone's, and who may have them, in the server settings.
 */
const registerStaticJams = () => {
  addFilter<ProfileTab[]>(Filter.ACCOUNT_SETTINGS_TABS, tabs =>
    staticJamStore.canManage
      ? [
          ...tabs,
          {
            id: 'static-jams',
            label: t('features.jam.static.title'),
            icon: RadioTowerIcon,
            component: StaticJamManager,
          },
        ]
      : tabs,
  )

  addFilter<SettingsTab[]>(Filter.SERVER_SETTINGS_TABS, tabs =>
    staticJamStore.isAdmin
      ? [
          ...tabs,
          {
            id: 'all-static-jams',
            label: t('features.jam.static.admin_title'),
            icon: RadioTowerIcon,
            component: StaticJamAdminPanel,
          },
        ]
      : tabs,
  )

  addToHookSlot('edit-user-form.fields', StaticJamQuotaFields)

  roomTheme.follow()
}

export const registerJam = () => {
  registerNavigation()
  registerPlaybackInterception()
  registerAnonymousGuests()
  registerStaticJams()
}
