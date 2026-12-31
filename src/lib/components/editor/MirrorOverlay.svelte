<script lang="ts">
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import type { PatternSize } from '$lib/pattern/creation/patternSize';
    import type { Mirror } from '$lib/pattern/editing/mirrorStitches';

    /**
     * @property mirror The directions in which the drawing is reflected.
     * @property size The size of the pattern.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        mirror: Mirror;
        size: PatternSize;
        view: EditorView;
    };

    const { mirror, size, view }: Props = $props();

    const width = $derived(size.columns * view.cell);
    const height = $derived(size.rows * view.cell);
</script>

<!-- In black and white to be visible on any color -->
<div
    class="pointer-events-none absolute"
    style:height="{height}px"
    style:left="{view.origin.x}px"
    style:top="{view.origin.y}px"
    style:width="{width}px"
>
    {#if mirror.isHorizontal}
        <div class="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white outline outline-black"></div>
    {/if}
    {#if mirror.isVertical}
        <div class="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-white outline outline-black"></div>
    {/if}
</div>
