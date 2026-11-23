import { clientUrl } from '@/utils/clientUrl'

export const JAM_CODE_PATTERN = '[A-Za-z2-9]{6}'

/** The permanent code of a static Jam. Generated codes match it too, so join forms take either. */
export const STATIC_JAM_CODE_PATTERN = '[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*'

export const STATIC_JAM_CODE_MAX_LENGTH = 64

const invitePath = (code: string, isStatic: boolean) => (isStatic ? `jam/s/${code}` : `jam/join/${code}`)

export const jamInviteLink = (code: string, isStatic = false) => clientUrl(`/${invitePath(code, isStatic)}`)

/** The link people share: a server route that carries the preview tags, then lands on `jamInviteLink()`. */
export const jamInviteShareLink = (code: string, isStatic = false) =>
  `${window.KOEL.base_url}${invitePath(code, isStatic)}`
