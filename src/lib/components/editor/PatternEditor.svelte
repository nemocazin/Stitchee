<script lang="ts">
    import EditorToolbar from './toolbar/EditorToolbar.svelte';
    import PatternCanvas from './canvas/PatternCanvas.svelte';
    import PatternCanvas3d from './canvas/PatternCanvas3d.svelte';
    import SelectionPanel from './stitch/SelectionPanel.svelte';
    import type { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import type { Editor } from '$lib/editor/editor.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternError } from '$lib/pattern/creation/createPattern';
    import { runEditorShortcut } from '$lib/shortcuts/editorShortcuts';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /**
     * @property display How the app is displayed.
     * @property editor The view and the tools of the pattern.
     * @property project The project to edit.
     */
    type Props = {
        display: DisplayOptions;
        editor: Editor;
        project: PatternProject;
    };

    const { display, editor, project }: Props = $props();

    const { error, mover, pattern, selection } = $derived(project);
    const { view } = $derived(editor);

    let canvas3d = $state<PatternCanvas3d>();

    /** Shows the whole pattern, in the current display mode. */
    function fitPattern(): void {
        if (display.flatMode) {
            view.fit();
        } else {
            canvas3d?.resetView();
        }
    }

    const errorMessages: Record<PatternError, () => string> = {
        outOfMemory: m.error_out_of_memory,
    };
</script>

<svelte:window
    onkeydown={event => {
        runEditorShortcut(event, editor, project, display.flatMode !== undefined);
    }}
/>

<main class="flex min-h-0 min-w-0 flex-col">
    <EditorToolbar {display} {editor} onFit={fitPattern} {project} />

    <!-- View -->
    <div class="relative min-h-0 flex-1 overflow-hidden" bind:clientWidth={view.width} bind:clientHeight={view.height}>
        {#if pattern && display.flatMode}
            <PatternCanvas displayMode={display.flatMode} {editor} {pattern} selectedCells={selection.cells} />
            <!-- The panel starts again for each selection, so that their changes are not undone together.
                It is hidden while the stitches are moved, to show where they go. -->
            {#key selection.mask}
                {#if selection.cells.length > 0 && !mover.isMoving}
                    <SelectionPanel cells={selection.cells} {pattern} {project} {view} />
                {/if}
            {/key}
        {:else if pattern}
            <PatternCanvas3d bind:this={canvas3d} {pattern} />
        {:else if error}
            <p class="flex size-full items-center justify-center text-destructive" role="alert">
                {errorMessages[error]()}
            </p>
        {/if}
    </div>
</main>
