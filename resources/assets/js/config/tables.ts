import { t } from '@/i18n'

export interface TableHeaderMenuItem<Column extends string, Field extends string> {
  column: Column
  label: string
  field?: Field
}

export const albumTableColumnConfig = {
  storageKey: 'album-table-columns',
  validColumns: ['name', 'artist', 'time', 'year', 'rating', 'favorite'] as const,
  defaultColumns: ['name', 'artist', 'rating', 'favorite'] as const,
  alwaysVisible: ['name'] as const,
} satisfies {
  storageKey: string
  validColumns: readonly AlbumTableColumnName[]
  defaultColumns: readonly AlbumTableColumnName[]
  alwaysVisible: readonly AlbumTableColumnName[]
}

export const albumTableMenuItems: readonly TableHeaderMenuItem<AlbumTableColumnName, AlbumListSortField>[] = [
  {
    column: 'name',
    get label() {
      return t('library.columns.name')
    },
    field: 'name',
  },
  {
    column: 'artist',
    get label() {
      return t('library.columns.artist')
    },
    field: 'artist_name',
  },
  {
    column: 'time',
    get label() {
      return t('library.columns.time')
    },
    field: 'length',
  },
  {
    column: 'year',
    get label() {
      return t('library.columns.year')
    },
    field: 'year',
  },
  {
    column: 'rating',
    get label() {
      return t('library.columns.rating')
    },
    field: 'rating',
  },
  {
    column: 'favorite',
    get label() {
      return t('library.columns.favorite')
    },
    field: 'favorite',
  },
]

export const artistTableColumnConfig = {
  storageKey: 'artist-table-columns',
  validColumns: ['name', 'rating', 'favorite'] as const,
  defaultColumns: ['name', 'rating', 'favorite'] as const,
  alwaysVisible: ['name'] as const,
} satisfies {
  storageKey: string
  validColumns: readonly ArtistTableColumnName[]
  defaultColumns: readonly ArtistTableColumnName[]
  alwaysVisible: readonly ArtistTableColumnName[]
}

export const artistTableMenuItems: readonly TableHeaderMenuItem<ArtistTableColumnName, ArtistListSortField>[] = [
  {
    column: 'name',
    get label() {
      return t('library.columns.name')
    },
    field: 'name',
  },
  {
    column: 'rating',
    get label() {
      return t('library.columns.rating')
    },
    field: 'rating',
  },
  {
    column: 'favorite',
    get label() {
      return t('library.columns.favorite')
    },
    field: 'favorite',
  },
]

export const radioStationTableColumnConfig = {
  storageKey: 'radio-station-table-columns',
  validColumns: ['name', 'description', 'created_at', 'favorite'] as const,
  defaultColumns: ['name', 'description', 'favorite'] as const,
  alwaysVisible: ['name'] as const,
} satisfies {
  storageKey: string
  validColumns: readonly RadioStationTableColumnName[]
  defaultColumns: readonly RadioStationTableColumnName[]
  alwaysVisible: readonly RadioStationTableColumnName[]
}

export const radioStationTableMenuItems: readonly TableHeaderMenuItem<
  RadioStationTableColumnName,
  RadioStationListSortField
>[] = [
  {
    column: 'name',
    get label() {
      return t('library.columns.name')
    },
    field: 'name',
  },
  {
    column: 'description',
    get label() {
      return t('library.columns.description')
    },
  },
  {
    column: 'created_at',
    get label() {
      return t('library.columns.date_added')
    },
    field: 'created_at',
  },
  {
    column: 'favorite',
    get label() {
      return t('library.columns.favorite')
    },
    field: 'favorite',
  },
]

export const playableListColumnConfig = {
  storageKey: 'playable-list-columns',
  validColumns: [
    'track',
    'genre',
    'year',
    'title',
    'artist',
    'album',
    'duration',
    'play_count',
    'rating',
    'favorite',
    'playlist_collaborator',
    'playlist_added_at',
  ] as const,
  defaultColumns: [
    'track',
    'title',
    'artist',
    'album',
    'duration',
    'favorite',
    'playlist_collaborator',
    'playlist_added_at',
  ] as const,
  alwaysVisible: ['title'] as const,
  responsive: true,
} satisfies {
  storageKey: string
  validColumns: readonly PlayableListColumnName[]
  defaultColumns: readonly PlayableListColumnName[]
  alwaysVisible: readonly PlayableListColumnName[]
  responsive: boolean
}
