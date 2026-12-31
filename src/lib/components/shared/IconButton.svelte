<script lang="ts">
    import type { Snippet } from 'svelte';
    import { Button } from '$lib/components/ui/button';

    /**
     * @property children The icon of the button.
     * @property isDisabled True if the button cannot be used.
     * @property label The description of the button, shown when it is hovered.
     * @property onClick Called when the button is clicked.
     */
    type Props = {
        children: Snippet;
        isDisabled?: boolean;
        label: string;
        onClick: () => void;
    };

    const { children, isDisabled = false, label, onClick }: Props = $props();
</script>

<Button variant="ghost" size="icon-lg" disabled={isDisabled} onclick={onClick} aria-label={label} title={label}>
    {@render children()}
</Button>
