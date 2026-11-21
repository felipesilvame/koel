import { logger } from '@/utils/logger'

type Notify = (message: string) => void

let notifyUser: Notify = message => logger.info(message)

/**
 * Lets Jam services tell the user something without depending on a component: the component that hosts the
 * Jam hands over its toaster.
 */
export const jamNotifier = {
  use(notify: Notify) {
    notifyUser = notify
  },

  notify(message: string) {
    notifyUser(message)
  },
}
