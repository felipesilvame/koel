<template>
  <ul>
    <template v-if="allowEdit">
      <MenuItem @click="edit">{{ t('common.actions.edit_ellipsis') }}</MenuItem>
    </template>
    <template v-if="allowDelete">
      <MenuItem v-if="user.is_prospect" @click="revokeInvite">{{ t('settings.users.revoke_invitation') }}</MenuItem>
      <MenuItem v-else @click="destroy">{{ t('common.actions.delete') }}</MenuItem>
    </template>
    <MenuItem v-if="!allowEdit && !allowDelete" class="italic pointer-events-none" data-testid="no-available-actions">
      {{ t('settings.users.no_actions') }}
    </MenuItem>
  </ul>
</template>

<script setup lang="ts">
import { computed, toRefs } from 'vue'
import { t } from '@/i18n'
import { defineAsyncComponent } from '@/utils/helpers'
import { userStore } from '@/stores/userStore'
import { usePolicies } from '@/composables/usePolicies'
import { useContextMenu } from '@/composables/useContextMenu'
import { useModal } from '@/composables/useModal'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useDialogBox } from '@/composables/useDialogBox'
import { invitationService } from '@/services/invitationService'
import { useErrorHandler } from '@/composables/useErrorHandler'

const props = defineProps<{ user: User }>()
const { user } = toRefs(props)

const { toastSuccess } = useMessageToaster()
const { showConfirmDialog } = useDialogBox()
const EditUserForm = defineAsyncComponent(() => import('@/components/user/EditUserForm.vue'))

const { MenuItem, trigger } = useContextMenu()
const { openModal } = useModal()
const { currentUserCan } = usePolicies()

const allowEdit = computed(() => !user.value.is_prospect && currentUserCan.editUser(user.value))
const allowDelete = computed(() => currentUserCan.deleteUser(user.value))

const edit = () => trigger(() => openModal<'EDIT_USER_FORM'>(EditUserForm, { user: user.value }))

const destroy = () =>
  trigger(async () => {
    if (!(await showConfirmDialog(t('settings.users.confirm_delete', { name: user!.value.name })))) {
      return
    }

    await userStore.destroy(user.value)
    toastSuccess(t('settings.users.deleted', { name: user.value.name }))
  })

const revokeInvite = async () => {
  if (!(await showConfirmDialog(t('settings.users.confirm_revoke', { email: user.value.email })))) {
    return
  }

  try {
    await invitationService.revoke(user.value)
    toastSuccess(t('settings.users.revoked', { email: user.value.email }))
  } catch (error: unknown) {
    useErrorHandler('dialog').handleHttpError(error, {
      404: t('settings.users.revoke_failed'),
    })
  }
}
</script>
