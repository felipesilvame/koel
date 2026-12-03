import { uuid } from '@/utils/crypto'

/**
 * Tells this page apart from the account's other devices in the same Jam: only the first of them controls it.
 */
export const jamDeviceId = uuid()
