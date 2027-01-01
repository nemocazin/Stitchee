<script lang="ts">
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import StitchPanel from './StitchPanel.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { formatNumber } from '$lib/shared/i18n.svelte';
    import { getCellBounds } from '$lib/pattern/cellBounds';
    import { getCommonContent } from '$lib/pattern/editing/getCommonContent';
    import type { Pattern } from '$lib/pattern/pattern';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /**
     * @property cells The positions of the selected stitches.
     * @property pattern The pattern that contains them.
     * @property project The project to edit.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        cells: number[];
        pattern: Pattern;
        project: PatternProject;
        view: EditorView;
    };

    const { cells, pattern, project, view }: Props = $props();

    const { hex, stitch } = $derived(getCommonContent(pattern, cells));

    // The panel is on the other side of the view, so that it hides the selection as little as possible.
    const bounds = $derived(getCellBounds(cells, pattern.columns));
    const center = $derived(view.origin.x + ((bounds.left + bounds.right) / 2) * view.cell);
    const isPanelOnLeft = $derived(center > view.width / 2);
</script>

<div
    class={[
        'absolute top-4 flex w-64 flex-col gap-3 rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10',
        { 'left-4': isPanelOnLeft, 'right-4': !isPanelOnLeft },
    ]}
    role="region"
    aria-label={m.selection()}
>
    {#if cells.length > 1}
        <p class="font-medium">{m.selection_count({ count: formatNumber(cells.length) })}</p>
    {/if}
    <StitchPanel
        {hex}
        palette={pattern.palette}
        {stitch}
        onColorChange={(newHex, group) => {
            project.changeSelectedColor(newHex, group);
        }}
        onErase={() => {
            project.eraseSelection();
        }}
        onStitchChange={newStitch => {
            project.changeSelectedStitches(newStitch);
        }}
    />
</div>
