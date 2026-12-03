export const Action = {
  APPLICATION_CREATED: 'application-created',
  QUEUE_ENDED: 'queue-ended',
  QUEUE_CHANGED: 'queue-changed',
  BROADCASTS_SUBSCRIBED: 'broadcasts-subscribed',
} as const

export const Filter = {
  ROUTES: 'routes',
  SCREENS: 'screens',
  MANAGE_SIDEBAR_ITEMS: 'manage-sidebar-items',
  SLOT: 'slot',
  PROFILE_MENU_ITEMS: 'profile-menu-items',
  PROFILE_INTEGRATIONS: 'profile-integrations',
  ACCOUNT_SETTINGS_TABS: 'account-settings-tabs',
  SERVER_SETTINGS_TABS: 'server-settings-tabs',
  SETTINGS_SERVICES: 'settings-services',
  SETTINGS_SECTION_GROUPS: 'settings-section-groups',
  POLICIES: 'policies',
  SELECTED_UPLOADS: 'selected-uploads',
  PLAYABLE_CONTEXT_MENU_SECTIONS: 'playable-context-menu-sections',
  FORGOT_PASSWORD_URL: 'forgot-password-url',
  PREFERENCE_ROWS: 'preference-rows',
  HOME_BLOCKS: 'home-blocks',
  SIDE_SHEET_TABS: 'side-sheet-tabs',
  PLAYBACK_SERVICE: 'playback-service',
  QUEUE_PERSISTENCE_ENABLED: 'queue-persistence-enabled',
  CROSSFADE_DURATION: 'crossfade-duration',
  PLAYBACK_SPEED_LOCKED: 'playback-speed-locked',
  BUFFERED_SOURCE_URL: 'buffered-source-url',
  TRACK_END_INTERCEPTED: 'track-end-intercepted',
  PLAYBACK_ERROR_INTERCEPTED: 'playback-error-intercepted',
  APP_LAYOUT: 'app-layout',
  API_ENDPOINT: 'api-endpoint',
  PREFERENCE_UPDATE_INTERCEPTED: 'preference-update-intercepted',
} as const

export type ActionName = (typeof Action)[keyof typeof Action]
export type FilterName = (typeof Filter)[keyof typeof Filter]
