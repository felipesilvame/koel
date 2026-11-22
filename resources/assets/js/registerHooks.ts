import { registerI18n } from '@/i18n/registerI18n'
import { registerJam } from '@/jam/registerJam'

export const registerHooks = async () => {
  registerJam()
  await registerI18n()
}
