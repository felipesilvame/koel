import { clientUrl } from '@/utils/clientUrl'

export const JAM_CODE_PATTERN = '[A-Za-z2-9]{6}'

export const jamInviteLink = (code: string) => clientUrl(`/jam/join/${code}`)
