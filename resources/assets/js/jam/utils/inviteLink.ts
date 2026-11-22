import { clientUrl } from '@/utils/clientUrl'

export const JAM_CODE_PATTERN = '[A-Za-z2-9]{6}'

export const jamInviteLink = (code: string) => clientUrl(`/jam/join/${code}`)

/** The link people share: a server route that carries the preview tags, then lands on `jamInviteLink()`. */
export const jamInviteShareLink = (code: string) => `${window.KOEL.base_url}jam/join/${code}`
