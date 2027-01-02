<script lang="ts">
    import TrashIcon from '@lucide/svelte/icons/trash-2';
    import StitchButton from './StitchButton.svelte';
    import StitchColorChooser from './StitchColorChooser.svelte';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button } from '$lib/components/ui/button';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { STITCHES, type PatternColor, type Stitch } from '$lib/pattern/pattern';

    /**
     * @property hex The color of the selected stitches as #RRGGBB, or undefined if they have different ones.
     * @property onColorChange Called with the new color, and a symbol shared by the colors to undo together.
     * @property onErase Called when the selected stitches must be deleted.
     * @property onStitchChange Called with the new type of stitch.
     * @property palette The colors of the pattern.
     * @property stitch The type of the selected stitches, or undefined if they have different ones.
     */
    type Props = {
        hex: string | undefined;
        onColorChange: (hex: string, group?: symbol) => void;
        onErase: () => void;
        onStitchChange: (stitch: Stitch) => void;
        palette: PatternColor[];
        stitch: Stitch | undefined;
    };

    const { hex, onColorChange, onErase, onStitchChange, palette, stitch }: Props = $props();
</script>

<!-- Type of stitch -->
<div class="grid grid-cols-6 gap-1" role="group" aria-label={m.stitch_type()}>
    {#each STITCHES as value (value)}
        <StitchButton isSelected={value === stitch} stitch={value} onSelect={onStitchChange} />
    {/each}
</div>

<StitchColorChooser {hex} {palette} onChange={onColorChange}>
    <Hint label={m.stitch_erase()} shortcut={m.shortcut_delete()}>
        {#snippet children(props)}
            <Button {...props} variant="destructive" size="icon" onclick={onErase} aria-label={m.stitch_erase()}>
                <TrashIcon />
            </Button>
        {/snippet}
    </Hint>
</StitchColorChooser>
