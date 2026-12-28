<script lang="ts">
    import * as AlertDialog from '$lib/components/ui/alert-dialog';
    import { m } from '$lib/generated/paraglide/messages.js';

    /**
     * @property isOpen True if the user must choose.
     * @property onCancel Called when the user keeps the edited stitches.
     * @property onConfirm Called when the user accepts to lose them.
     */
    type Props = {
        isOpen: boolean;
        onCancel: () => void;
        onConfirm: () => void;
    };

    const { isOpen, onCancel, onConfirm }: Props = $props();

    /**
     * Keeps the stitches when the dialog is closed without an answer, for example with the Escape key.
     * @param isStillOpen True if the dialog stays open.
     */
    function handleOpenChange(isStillOpen: boolean): void {
        if (!isStillOpen) {
            onCancel();
        }
    }
</script>

<AlertDialog.Root bind:open={() => isOpen, handleOpenChange}>
    <AlertDialog.Content>
        <AlertDialog.Header>
            <AlertDialog.Title>{m.discard_title()}</AlertDialog.Title>
            <AlertDialog.Description>{m.discard_description()}</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
            <AlertDialog.Cancel>{m.discard_cancel()}</AlertDialog.Cancel>
            <AlertDialog.Action onclick={onConfirm}>{m.discard_confirm()}</AlertDialog.Action>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
