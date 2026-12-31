<script lang="ts">
    import EditorToolbar from './EditorToolbar.svelte';
    import PatternCanvas from './PatternCanvas.svelte';
    import PencilOptions from './PencilOptions.svelte';
    import SelectionPanel from './SelectionPanel.svelte';
    import type { Editor } from '$lib/editor/editor.svelte';
    import { runShortcut } from '$lib/editor/shortcuts';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternError } from '$lib/pattern/creation/createPattern';
    import type { DisplayMode } from '$lib/pattern/pattern';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /**
     * @property displayMode How the pattern is displayed.
     * @property editor The view and the tools of the pattern.
     * @property onDisplayModeChange Called when the display mode is changed.
     * @property onSidebarShow Called to show the sidebar, or undefined if it is already visible.
     * @property project The project to edit.
     */
    type Props = {
        displayMode: DisplayMode;
        editor: Editor;
        onDisplayModeChange: (displayMode: DisplayMode) => void;
        onSidebarShow: (() => void) | undefined;
        project: PatternProject;
    };

    const { displayMode, editor, onDisplayModeChange, onSidebarShow, project }: Props = $props();

    const { error, pattern, pencil, selection } = $derived(project);
    const { view } = $derived(editor);

    const errorMessages: Record<PatternError, () => string> = {
        outOfMemory: m.error_out_of_memory,
    };
</script>

<svelte:window
    onkeydown={event => {
        runShortcut(event, editor, project);
    }}
/>

<main class="flex min-h-0 min-w-0 flex-col">
    <EditorToolbar
        {displayMode}
        {editor}
        hasPattern={pattern !== undefined}
        history={project.history}
        {onDisplayModeChange}
        {onSidebarShow}
    >
        {#snippet toolOptions()}
            {#if pattern && editor.tool.hasPencilOptions}
                <PencilOptions
                    hex={pencil.color}
                    palette={pattern.palette}
                    stitch={pencil.stitch}
                    onColorChange={hex => {
                        pencil.pickColor(hex);
                    }}
                    onStitchChange={stitch => {
                        pencil.stitch = stitch;
                    }}
                />
            {/if}
        {/snippet}
    </EditorToolbar>

    <!-- View -->
    <div class="relative min-h-0 flex-1 overflow-hidden" bind:clientWidth={view.width} bind:clientHeight={view.height}>
        {#if pattern}
            <PatternCanvas {displayMode} {editor} {pattern} selectedCells={selection.cells} />
            <!-- The panel starts again for each selection, so that their changes are not undone together. -->
            {#key selection.mask}
                {#if selection.cells.length > 0}
                    <SelectionPanel cells={selection.cells} {pattern} {project} {view} />
                {/if}
            {/key}
        {:else if error}
            <p class="flex size-full items-center justify-center text-destructive" role="alert">
                {errorMessages[error]()}
            </p>
        {/if}
    </div>
</main>
