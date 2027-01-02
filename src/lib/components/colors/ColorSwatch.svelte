<script lang="ts">
    import ColorPicker from './ColorPicker.svelte';
    import Hint from '$lib/components/shared/Hint.svelte';
    import * as Popover from '$lib/components/ui/popover';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { cn } from '$lib/utils';

    /**
     * @property hex The color, as #RRGGBB.
     * @property isCopyTarget True if this color is about to be replaced by a copy of another one.
     * @property isCopying True if the user is choosing a color to copy.
     * @property isOpen True if the picker of this color is open.
     * @property onChange Called with the new color, as #RRGGBB, and a symbol shared by the changes to undo together.
     * @property onCopy Called with this color when it is the one to copy.
     * @property onCopyStart Called when the user wants to copy another color to this one.
     * @property onOpenChange Called when the picker is opened or closed.
     */
    type Props = {
        hex: string;
        isCopyTarget: boolean;
        isCopying: boolean;
        isOpen: boolean;
        onChange: (hex: string, group: symbol) => void;
        onCopy: (hex: string) => void;
        onCopyStart: () => void;
        onOpenChange: (isOpen: boolean) => void;
    };

    const { hex, isCopyTarget, isCopying, isOpen, onChange, onCopy, onCopyStart, onOpenChange }: Props = $props();

    const swatchClass =
        'size-10 shrink-0 cursor-pointer rounded-lg border border-foreground/15 outline-none transition-shadow hover:ring-3 hover:ring-ring/50 focus-visible:ring-3 focus-visible:ring-ring';

    /** Closes the picker, so that the other colors can be clicked. */
    function handleCopyStart(): void {
        onOpenChange(false);
        onCopyStart();
    }
</script>

{#if isCopying}
    <Hint label={m.color_copy({ hex })} side="left">
        {#snippet children(props)}
            <button
                {...props}
                type="button"
                class={cn(swatchClass, 'cursor-crosshair', isCopyTarget && 'ring-3 ring-ring')}
                style:background-color={hex}
                aria-label={m.color_copy({ hex })}
                onclick={() => {
                    onCopy(hex);
                }}
            ></button>
        {/snippet}
    </Hint>
{:else}
    <Popover.Root bind:open={() => isOpen, onOpenChange}>
        <Hint label={m.color_edit({ hex })} side="left">
            {#snippet children(props)}
                <Popover.Trigger
                    {...props}
                    class={cn(swatchClass, isOpen && 'ring-3 ring-ring')}
                    style="background-color: {hex}"
                    aria-label={m.color_edit({ hex })}
                />
            {/snippet}
        </Hint>
        <Popover.Content side="left" align="start" sideOffset={12} class="w-64 gap-3 p-3">
            <ColorPicker {hex} {onChange} onCopyStart={handleCopyStart} />
        </Popover.Content>
    </Popover.Root>
{/if}
