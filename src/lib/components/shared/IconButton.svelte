<script lang="ts">
    import type { Snippet } from 'svelte';
    import Hint from './Hint.svelte';
    import { Button } from '$lib/components/ui/button';

    /**
     * @property children The icon of the button.
     * @property isDisabled True if the button cannot be used.
     * @property label The description of the button, shown when it is hovered.
     * @property onClick Called when the button is clicked.
     * @property shortcut The keys that do the same thing, if any.
     */
    type Props = {
        children: Snippet;
        isDisabled?: boolean;
        label: string;
        onClick: () => void;
        shortcut?: string;
    };

    const { children: icon, isDisabled = false, label, onClick, shortcut }: Props = $props();
</script>

<Hint {label} {shortcut}>
    {#snippet children(props)}
        <Button {...props} variant="ghost" size="icon-lg" disabled={isDisabled} onclick={onClick} aria-label={label}>
            {@render icon()}
        </Button>
    {/snippet}
</Hint>
