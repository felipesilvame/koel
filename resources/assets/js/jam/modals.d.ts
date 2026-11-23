import type { StaticJam } from '@/jam/types'

declare module '@/config/modals' {
  interface Modals {
    CREATE_STATIC_JAM_FORM: { choosesOwner: boolean }
    EDIT_STATIC_JAM_FORM: { staticJam: StaticJam }
    JAM_INVITE_QR: { link: string }
  }
}
