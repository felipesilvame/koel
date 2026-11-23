<template>
  <li class="flex flex-wrap items-center gap-4 rounded-md bg-k-fg-5 p-4" data-testid="static-jam-list-item">
    <img v-if="staticJam.logo" :src="staticJam.logo" alt="" class="size-12 shrink-0 rounded-md object-contain" />
    <span v-else class="size-12 shrink-0 rounded-md bg-k-fg-5 flex items-center justify-center text-k-fg-50">
      <RadioTowerIcon :size="20" />
    </span>

    <div class="flex-1 min-w-40 overflow-hidden">
      <h4 class="text-k-fg truncate">
        {{ staticJam.name }}
        <span v-if="!staticJam.is_active" class="text-k-danger text-sm">{{ t('features.jam.static.inactive') }}</span>
      </h4>
      <p class="text-k-fg-70 text-[.95rem] truncate">{{ summary }}</p>
    </div>

    <div class="flex flex-wrap gap-2">
      <Btn v-if="staticJam.is_active" size="small" variant="highlight" @click.prevent="open">
        {{ t('common.actions.open') }}
      </Btn>
      <Btn
        size="small"
        variant="neutral"
        :title="t('features.jam.static.copy_link')"
        @click.prevent="copyPermanentLink"
      >
        <Icon :icon="faLink" />
        <span class="sr-only">{{ t('features.jam.static.copy_link') }}</span>
      </Btn>
      <Btn v-if="canEdit" size="small" variant="neutral" @click.prevent="edit">
        {{ t('common.actions.edit_ellipsis') }}
      </Btn>
      <Btn size="small" variant="destructive" @click.prevent="destroy">{{ t('common.actions.delete') }}</Btn>
    </div>
  </li>
</template>

<script lang="ts" setup>
import { faLink } from '@fortawesome/free-solid-svg-icons'
import { RadioTowerIcon } from 'lucide-vue-next'
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import { copyText, defineAsyncComponent } from '@/utils/helpers'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useModal } from '@/composables/useModal'
import { useRouter } from '@/composables/useRouter'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import { jamInviteShareLink } from '@/jam/utils/inviteLink'
import type { StaticJam } from '@/jam/types'

import Btn from '@/components/ui/form/Btn.vue'

const EditStaticJamForm = defineAsyncComponent(() => import('@/jam/components/static/EditStaticJamForm.vue'))

const props = withDefaults(defineProps<{ staticJam: StaticJam; showsOwner?: boolean }>(), { showsOwner: false })

const { go, url } = useRouter()
const { openModal } = useModal()
const { showConfirmDialog } = useDialogBox()
const { handleHttpError } = useErrorHandler('dialog')
const { toastInfo, toastSuccess } = useMessageToaster()

const canEdit = computed(() => staticJamStore.canEditRoomsOfUser(props.staticJam.owner.id))

const summary = computed(() =>
  [
    props.staticJam.code,
    tc('features.jam.static.listeners', props.staticJam.listeners_count),
    ...(props.showsOwner ? [props.staticJam.owner.name] : []),
  ].join(' · '),
)

const runOrReportError = async (action: () => Promise<void>) => {
  try {
    await action()
  } catch (error: unknown) {
    handleHttpError(error)
  }
}

/**
 * Someone in another Jam has to leave it first, so that switching stays their call.
 */
const open = () =>
  runOrReportError(async () => {
    const currentSession = jamStore.state.session

    if (currentSession && currentSession.id !== props.staticJam.session_id) {
      toastInfo(t('features.jam.join.leave_first'))
      return
    }

    currentSession || (await jamSession.join(props.staticJam.code))
    go(url('jam'))
  })

const copyPermanentLink = async () => {
  await copyText(jamInviteShareLink(props.staticJam.code, true))
  toastSuccess(t('features.jam.static.link_copied'))
}

const edit = () => openModal<'EDIT_STATIC_JAM_FORM'>(EditStaticJamForm, { staticJam: props.staticJam })

const destroy = async () => {
  const { name } = props.staticJam

  if (!(await showConfirmDialog(t('features.jam.static.confirm_delete', { name })))) {
    return
  }

  await runOrReportError(async () => {
    await staticJamStore.destroy(props.staticJam)
    toastSuccess(t('features.jam.static.deleted', { name }))
  })
}
</script>
