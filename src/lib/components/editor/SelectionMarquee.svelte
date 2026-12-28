<script lang="ts">
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import type { CellBounds } from '$lib/pattern/cellBounds';

    /**
     * @property area The cells inside of the rectangle.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        area: CellBounds;
        view: EditorView;
    };

    const { area, view }: Props = $props();
</script>

<!-- In black and white to be visible on any color -->
<div
    class="pointer-events-none absolute bg-ring/30 ring-2 ring-white outline-2 outline-black"
    style:height="{(area.bottom - area.top) * view.cell}px"
    style:left="{view.origin.x + area.left * view.cell}px"
    style:top="{view.origin.y + area.top * view.cell}px"
    style:width="{(area.right - area.left) * view.cell}px"
></div>
