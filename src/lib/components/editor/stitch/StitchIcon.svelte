<script lang="ts">
    import { STITCH_LINES } from '$lib/pattern/drawing/drawStitches';
    import type { Stitch } from '$lib/pattern/pattern';

    /**
     * @property stitch The stitch to draw.
     */
    type Props = {
        stitch: Stitch;
    };

    const { stitch }: Props = $props();
</script>

<svg viewBox="0 0 1 1" class="size-5" fill="none" stroke="currentColor" aria-hidden="true">
    <!-- The cell, to tell apart the edges -->
    <rect x="0.02" y="0.02" width="0.96" height="0.96" stroke-width="0.04" opacity="0.35" />
    {#each STITCH_LINES[stitch] as { end, start } (start.join() + end.join())}
        <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke-width="0.16" />
    {/each}
</svg>
