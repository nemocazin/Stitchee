<script lang="ts">
    import { Tooltip as TooltipPrimitive } from 'bits-ui';
    import type { Snippet } from 'svelte';
    import * as Tooltip from '$lib/components/ui/tooltip';

    /**
     * Describes an element when it is hovered, or focused with the keyboard.
     * @details The element must also have its own accessible name, because the hint only exists while it is shown.
     * @property children The element, which must receive the attributes given by the snippet.
     * @property label The description of the element.
     * @property shortcut The keys that do the same thing, if any.
     * @property side The side of the element where the hint is shown, if there is enough space.
     */
    type Props = {
        children: Snippet<[Record<string, unknown>]>;
        label: string;
        shortcut?: string | undefined;
        side?: 'bottom' | 'left' | 'right' | 'top';
    };

    const { children, label, shortcut, side = 'bottom' }: Props = $props();
</script>

<Tooltip.Root>
    <!-- `Tooltip.Trigger` is not used, because it would replace the `data-slot` of the element, which some styles need. -->
    <TooltipPrimitive.Trigger>
        {#snippet child({ props })}
            {@render children(props)}
        {/snippet}
    </TooltipPrimitive.Trigger>
    <Tooltip.Content
        {side}
        sideOffset={6}
        class="gap-2 bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10"
        arrowClasses="hidden"
    >
        {label}
        {#if shortcut !== undefined}
            <kbd class="rounded-sm bg-selected px-1.5 py-0.5 font-sans font-medium text-selected-foreground">
                {shortcut}
            </kbd>
        {/if}
    </Tooltip.Content>
</Tooltip.Root>
