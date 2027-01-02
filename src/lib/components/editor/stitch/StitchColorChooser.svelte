<script lang="ts">
    import type { Snippet } from 'svelte';
    import ColorPicker from '$lib/components/colors/ColorPicker.svelte';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button } from '$lib/components/ui/button';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternColor } from '$lib/pattern/pattern';
    import { cn } from '$lib/utils';

    /**
     * @property children Buttons to add at the bottom, if any.
     * @property hex The current color as #RRGGBB, or undefined if there are several ones.
     * @property onChange Called with the new color, and a symbol shared by the colors to undo together.
     * @property palette The colors of the pattern.
     */
    type Props = {
        children?: Snippet;
        hex: string | undefined;
        onChange: (hex: string, group?: symbol) => void;
        palette: PatternColor[];
    };

    const { children: buttons, hex, onChange, palette }: Props = $props();

    // Color shown by the picker when there is no current one.
    const DEFAULT_COLOR = '#000000';

    let isPickerOpen = $state(false);

    // Several positions of the palette can have the same color: it is only shown once.
    const colors = $derived([...new Set(palette.filter(({ count }) => count > 0).map(color => color.hex))]);

    // The picker is the only choice as long as the pattern has no color.
    const isPickerVisible = $derived(isPickerOpen || colors.length === 0);

    /** Shows either the colors of the pattern, or the picker to choose any other color. */
    function togglePicker(): void {
        isPickerOpen = !isPickerOpen;
    }
</script>

{#if isPickerVisible}
    <ColorPicker hex={hex ?? DEFAULT_COLOR} {onChange} />
{:else}
    <div class="-m-1 grid max-h-32 grid-cols-7 gap-2 overflow-y-auto p-1" role="group" aria-label={m.stitch_color()}>
        {#each colors as color (color)}
            <Hint label={color}>
                {#snippet children(props)}
                    <button
                        {...props}
                        type="button"
                        class={cn(
                            'aspect-square cursor-pointer rounded-md border border-foreground/15 outline-none hover:ring-2 hover:ring-ring/50 focus-visible:ring-2 focus-visible:ring-ring',
                            color === hex && 'ring-2 ring-ring',
                        )}
                        style:background-color={color}
                        aria-label={m.stitch_use_color({ hex: color })}
                        aria-pressed={color === hex}
                        onclick={() => {
                            onChange(color);
                        }}
                    ></button>
                {/snippet}
            </Hint>
        {/each}
    </div>
{/if}

<div class="flex gap-2">
    {#if colors.length > 0}
        <Button variant="outline" class="flex-1" onclick={togglePicker}>
            {#if isPickerOpen}
                {m.stitch_pattern_colors()}
            {:else}
                {m.stitch_other_color()}
            {/if}
        </Button>
    {/if}
    {@render buttons?.()}
</div>
