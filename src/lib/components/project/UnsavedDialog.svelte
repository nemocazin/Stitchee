<script lang="ts">
    import * as AlertDialog from '$lib/components/ui/alert-dialog';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { UnsavedGuard } from '$lib/project/file/unsavedGuard.svelte';

    /**
     * @property guard Protects the changes that are not saved.
     */
    type Props = {
        guard: UnsavedGuard;
    };

    const { guard }: Props = $props();

    /**
     * Keeps the changes when the dialog is closed without an answer, for example with the Escape key.
     * @param isStillOpen True if the dialog stays open.
     */
    async function handleOpenChange(isStillOpen: boolean): Promise<void> {
        if (!isStillOpen) {
            await guard.cancel();
        }
    }
</script>

<AlertDialog.Root bind:open={() => guard.isAsking, handleOpenChange}>
    <AlertDialog.Content>
        <AlertDialog.Header>
            <AlertDialog.Title>{m.unsaved_title()}</AlertDialog.Title>
            <AlertDialog.Description>{m.unsaved_description()}</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
            <AlertDialog.Cancel>{m.unsaved_cancel()}</AlertDialog.Cancel>
            <AlertDialog.Action
                variant="outline"
                onclick={async () => {
                    await guard.continueWithoutSaving();
                }}
            >
                {m.unsaved_discard()}
            </AlertDialog.Action>
            <AlertDialog.Action
                onclick={async () => {
                    await guard.saveAndContinue();
                }}
            >
                {m.project_save()}
            </AlertDialog.Action>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
