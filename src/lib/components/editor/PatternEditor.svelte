<script lang="ts">
    import ImageIcon from '@lucide/svelte/icons/image';
    import EditorToolbar from './EditorToolbar.svelte';
    import type { Tool } from './editorTypes';
    import { EditorView } from './editorView.svelte';
    import PatternCanvas from './PatternCanvas.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternError } from '$lib/pattern/creation/createPattern';
    import type { DisplayMode, Pattern } from '$lib/pattern/pattern';

    /**
     * @property displayMode How the pattern is displayed.
     * @property error The reason why the pattern cannot be created, if any.
     * @property onDisplayModeChange Called when the display mode is changed.
     * @property pattern The pattern to edit, or undefined if there is none.
     */
    type Props = {
        displayMode: DisplayMode;
        error: PatternError | undefined;
        onDisplayModeChange: (displayMode: DisplayMode) => void;
        pattern: Pattern | undefined;
    };

    const { displayMode, error, onDisplayModeChange, pattern }: Props = $props();

    const errorMessages: Record<PatternError, () => string> = {
        outOfMemory: m.error_out_of_memory,
    };

    const view = new EditorView(() => pattern);
    let tool = $state<Tool>('move');

    /**
     * Selects a tool.
     * @param newTool The tool to use.
     */
    function handleToolChange(newTool: Tool): void {
        tool = newTool;
    }
</script>

<main class="flex min-h-0 min-w-0 flex-col">
    <EditorToolbar
        {displayMode}
        hasPattern={pattern !== undefined}
        {tool}
        {view}
        {onDisplayModeChange}
        onToolChange={handleToolChange}
    />

    <!-- View -->
    <div class="relative min-h-0 flex-1 overflow-hidden" bind:clientWidth={view.width} bind:clientHeight={view.height}>
        {#if pattern}
            <PatternCanvas {displayMode} {pattern} {view} canPan={tool === 'move'} />
        {:else if error}
            <p class="flex size-full items-center justify-center text-destructive" role="alert">
                {errorMessages[error]()}
            </p>
        {:else}
            <div class="flex size-full flex-col items-center justify-center gap-2 text-center">
                <ImageIcon class="mb-2 size-12 text-ring" strokeWidth={1.5} />
                <p class="text-lg font-medium">{m.canvas_empty_title()}</p>
                <p class="text-sm text-muted-foreground">{m.canvas_empty_hint()}</p>
            </div>
        {/if}
    </div>
</main>
