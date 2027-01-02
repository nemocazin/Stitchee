<script lang="ts">
    import RedoIcon from '@lucide/svelte/icons/redo-2';
    import UndoIcon from '@lucide/svelte/icons/undo-2';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { EditHistory } from '$lib/project/editHistory.svelte';

    /**
     * @property history The edits of the pattern.
     */
    type Props = {
        history: EditHistory;
    };

    const { history }: Props = $props();
</script>

<div class="flex gap-1">
    <IconButton
        isDisabled={!history.canUndo}
        label={m.undo()}
        onClick={() => {
            history.undo();
        }}
        shortcut={m.shortcut({ key: 'Z' })}
    >
        <UndoIcon />
    </IconButton>
    <IconButton
        isDisabled={!history.canRedo}
        label={m.redo()}
        onClick={() => {
            history.redo();
        }}
        shortcut={m.shortcut({ key: 'Y' })}
    >
        <RedoIcon />
    </IconButton>
</div>
