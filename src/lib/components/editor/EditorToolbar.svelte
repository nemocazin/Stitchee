<script lang="ts">
    import EraserIcon from '@lucide/svelte/icons/eraser';
    import GridIcon from '@lucide/svelte/icons/grid-3x3';
    import HandIcon from '@lucide/svelte/icons/hand';
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import PencilIcon from '@lucide/svelte/icons/pencil';
    import PipetteIcon from '@lucide/svelte/icons/pipette';
    import RedoIcon from '@lucide/svelte/icons/redo-2';
    import UndoIcon from '@lucide/svelte/icons/undo-2';
    import CrossStitchIcon from '@lucide/svelte/icons/x';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import type { Tool } from './editorTypes';
    import type { EditorView } from './editorView.svelte';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Separator } from '$lib/components/ui/separator';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { DisplayMode } from '$lib/pattern/pattern';

    /**
     * @property displayMode How the pattern is displayed.
     * @property hasPattern True if there is a pattern in the editor.
     * @property onDisplayModeChange Called when the display mode is changed.
     * @property onToolChange Called when another tool is selected.
     * @property tool The selected tool.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        displayMode: DisplayMode;
        hasPattern: boolean;
        onDisplayModeChange: (displayMode: DisplayMode) => void;
        onToolChange: (tool: Tool) => void;
        tool: Tool;
        view: EditorView;
    };

    const { displayMode, hasPattern, onDisplayModeChange, onToolChange, tool, view }: Props = $props();
</script>

<div class="flex h-16 shrink-0 items-center gap-3 border-b bg-card px-5">
    <!-- Tools. Only "move" has an effect for now: the pattern cannot be edited yet. -->
    <ChoiceGroup
        isIconOnly
        label={m.tools()}
        choices={[
            { icon: HandIcon, label: m.tool_move(), value: 'move' },
            { icon: PencilIcon, label: m.tool_draw(), value: 'draw' },
            { icon: EraserIcon, label: m.tool_erase(), value: 'erase' },
            { icon: PipetteIcon, label: m.tool_pick(), value: 'pick' },
        ]}
        value={tool}
        onChange={onToolChange}
    />

    <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

    <!-- History -->
    <div class="flex gap-1">
        <Button variant="ghost" size="icon-lg" disabled aria-label={m.undo()} title={m.undo()}><UndoIcon /></Button>
        <Button variant="ghost" size="icon-lg" disabled aria-label={m.redo()} title={m.redo()}><RedoIcon /></Button>
    </div>

    <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

    <!-- Display mode -->
    <ChoiceGroup
        label={m.display_mode()}
        choices={[
            { icon: GridIcon, label: m.display_pixels(), value: 'pixels' },
            { icon: CrossStitchIcon, label: m.display_stitches(), value: 'stitches' },
        ]}
        value={displayMode}
        onChange={onDisplayModeChange}
    />

    <!-- Zoom -->
    <div class="ml-auto flex items-center gap-1">
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern || !view.canZoomOut}
            onclick={() => {
                view.changeZoom(-1);
            }}
            aria-label={m.zoom_out()}
            title={m.zoom_out()}
        >
            <ZoomOutIcon />
        </Button>
        <span class="w-14 text-center text-sm tabular-nums">{Math.round(view.zoom * 100)}%</span>
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern || !view.canZoomIn}
            onclick={() => {
                view.changeZoom(1);
            }}
            aria-label={m.zoom_in()}
            title={m.zoom_in()}
        >
            <ZoomInIcon />
        </Button>
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern}
            onclick={() => {
                view.fit();
            }}
            aria-label={m.zoom_fit()}
            title={m.zoom_fit()}
        >
            <MaximizeIcon />
        </Button>
    </div>
</div>
