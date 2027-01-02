<script lang="ts">
    import type { Snippet } from 'svelte';
    import Hint from './Hint.svelte';
    import { Button } from '$lib/components/ui/button';

    /**
     * @property children The icon of the button.
     * @property isPressed True if what the button controls is active.
     * @property label The description of the button, shown when it is hovered.
     * @property onClick Called when the button is clicked.
     */
    type Props = {
        children: Snippet;
        isPressed: boolean;
        label: string;
        onClick: () => void;
    };

    const { children: icon, isPressed, label, onClick }: Props = $props();
</script>

<Hint {label}>
    {#snippet children(props)}
        <Button
            {...props}
            variant="ghost"
            size="icon"
            class="aria-pressed:bg-selected aria-pressed:text-selected-foreground"
            aria-label={label}
            aria-pressed={isPressed}
            onclick={onClick}
        >
            {@render icon()}
        </Button>
    {/snippet}
</Hint>
