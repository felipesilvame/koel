<template>
  <section class="flex flex-col gap-2">
    <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">Invite</h3>

    <div class="flex flex-wrap items-center gap-4">
      <code class="text-3xl tracking-[0.3em] text-k-fg" data-testid="jam-code">{{ code }}</code>

      <Btn size="small" variant="neutral" @click.prevent="copyInviteLink">
        <Icon :icon="faLink" class="mr-1" />
        Copy invite link
      </Btn>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { faLink } from '@fortawesome/free-solid-svg-icons'
import { copyText } from '@/utils/helpers'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { jamInviteLink } from '@/jam/utils/inviteLink'

import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ code: string }>()

const { toastSuccess } = useMessageToaster()

const copyInviteLink = async () => {
  await copyText(jamInviteLink(props.code))
  toastSuccess('Invite link copied.')
}
</script>
