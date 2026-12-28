<script lang="ts">
    import StitchIcon from './StitchIcon.svelte';
    import { Button } from '$lib/components/ui/button';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Stitch } from '$lib/pattern/pattern';

    /**
     * @property isSelected True if this is the current stitch.
     * @property onSelect Called with the stitch when the button is clicked.
     * @property stitch The stitch that the button selects.
     */
    type Props = {
        isSelected: boolean;
        onSelect: (stitch: Stitch) => void;
        stitch: Stitch;
    };

    const { isSelected, onSelect, stitch }: Props = $props();

    const labels: Record<Stitch, () => string> = {
        bottom: m.stitch_bottom,
        bottomLeft: m.stitch_bottom_left,
        bottomRight: m.stitch_bottom_right,
        cross: m.stitch_cross,
        diagonalDown: m.stitch_diagonal_down,
        diagonalUp: m.stitch_diagonal_up,
        left: m.stitch_left,
        right: m.stitch_right,
        top: m.stitch_top,
        topLeft: m.stitch_top_left,
        topRight: m.stitch_top_right,
    };
    const label = $derived(labels[stitch]());
</script>

<Button
    variant="ghost"
    size="icon"
    class="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
    aria-label={label}
    aria-pressed={isSelected}
    title={label}
    onclick={() => {
        onSelect(stitch);
    }}
>
    <StitchIcon {stitch} />
</Button>
