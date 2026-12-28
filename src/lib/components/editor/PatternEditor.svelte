<script lang="ts">
    import EraserIcon from '@lucide/svelte/icons/eraser';
    import GridIcon from '@lucide/svelte/icons/grid-3x3';
    import HandIcon from '@lucide/svelte/icons/hand';
    import ImageIcon from '@lucide/svelte/icons/image';
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import PencilIcon from '@lucide/svelte/icons/pencil';
    import PipetteIcon from '@lucide/svelte/icons/pipette';
    import RedoIcon from '@lucide/svelte/icons/redo-2';
    import UndoIcon from '@lucide/svelte/icons/undo-2';
    import CrossStitchIcon from '@lucide/svelte/icons/x';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import type { Point, ZoomDirection } from './editorTypes';
    import PatternCanvas from './PatternCanvas.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Separator } from '$lib/components/ui/separator';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternError } from '$lib/pattern/createPattern';
    import type { DisplayMode, Pattern } from '$lib/pattern/pattern';

    /** Space kept around the pattern when it is fitted to the view, in pixels. */
    const MARGIN = 40;

    /** Part of the pattern that always stays in the view, in pixels. */
    const MIN_VISIBLE = 80;

    // Zoom levels, 1 being the whole pattern fitted to the view.
    const MIN_ZOOM = 0.25;
    const MAX_ZOOM = 8;
    const ZOOM_STEP = 1.25;

    /** Whatever the size of the pattern, stitches can always be enlarged to this size, in pixels. */
    const MAX_CELL = 40;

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

    // Only "move" has an effect for now: the pattern cannot be edited yet.
    const tools = [
        { value: 'move', label: m.tool_move(), Icon: HandIcon },
        { value: 'draw', label: m.tool_draw(), Icon: PencilIcon },
        { value: 'erase', label: m.tool_erase(), Icon: EraserIcon },
        { value: 'pick', label: m.tool_pick(), Icon: PipetteIcon },
    ];

    let tool = $state('move');

    // Size of the view, in pixels.
    let width = $state(0);
    let height = $state(0);

    // Zoom and position asked by the user, before the limits are applied.
    let requestedZoom = $state(1);
    let requestedOffset = $state<Point>({ x: 0, y: 0 });

    const fitCell = $derived(getFitCell());
    const maxZoom = $derived(Math.max(MAX_ZOOM, MAX_CELL / fitCell));

    // The limits depend on the pattern and on the window, so they are applied here rather than when zooming or panning.
    const zoom = $derived(clamp(requestedZoom, MIN_ZOOM, maxZoom));
    const cell = $derived(fitCell * zoom);
    const offset = $derived<Point>({
        x: clampOffset(requestedOffset.x, width, (pattern?.columns ?? 0) * cell),
        y: clampOffset(requestedOffset.y, height, (pattern?.rows ?? 0) * cell),
    });

    /**
     * Computes the size of a stitch when the whole pattern fits in the view.
     * @returns The size of a stitch, in pixels.
     */
    function getFitCell(): number {
        if (!pattern) {
            return 1;
        }
        const availableWidth = Math.max(1, width - MARGIN * 2);
        const availableHeight = Math.max(1, height - MARGIN * 2);
        return Math.min(availableWidth / pattern.columns, availableHeight / pattern.rows);
    }

    /**
     * Keeps a value between two limits.
     * @param value The value to limit.
     * @param min The lowest value allowed.
     * @param max The highest value allowed.
     * @returns The limited value.
     */
    function clamp(value: number, min: number, max: number): number {
        return Math.min(max, Math.max(min, value));
    }

    /**
     * Limits the position of the pattern, so that a part of it always stays in the view.
     * @param value The position of the center of the pattern, on one axis.
     * @param viewSize The size of the view on this axis, in pixels.
     * @param patternSize The size of the pattern on this axis, in pixels.
     * @returns The limited position.
     */
    function clampOffset(value: number, viewSize: number, patternSize: number): number {
        const limit = Math.max(0, (viewSize + patternSize) / 2 - MIN_VISIBLE);
        return clamp(value, -limit, limit);
    }

    /**
     * Zooms in or out by one step.
     * @param direction The direction of the zoom.
     * @param point The point that stays at the same place, which is the center of the view by default.
     */
    function changeZoom(direction: ZoomDirection, point: Point = { x: 0, y: 0 }): void {
        const nextZoom = clamp(zoom * ZOOM_STEP ** direction, MIN_ZOOM, maxZoom);
        const ratio = nextZoom / zoom;

        // Move the pattern away from the point as much as it is enlarged.
        requestedOffset = {
            x: point.x - (point.x - offset.x) * ratio,
            y: point.y - (point.y - offset.y) * ratio,
        };
        requestedZoom = nextZoom;
    }

    /**
     * Moves the pattern.
     * @param deltaX The horizontal distance, in pixels.
     * @param deltaY The vertical distance, in pixels.
     */
    function pan(deltaX: number, deltaY: number): void {
        requestedOffset = { x: offset.x + deltaX, y: offset.y + deltaY };
    }

    /**
     * Selects a tool.
     * @details The value is empty when the active tool is clicked: it is ignored to keep the tool active.
     * @param value The value of the clicked tool.
     */
    function selectTool(value: string): void {
        if (value !== '') {
            tool = value;
        }
    }

    /**
     * Changes how the pattern is displayed.
     * @details The value is empty when the active button is clicked: it is ignored to keep the button active.
     * @param value The value of the clicked button.
     */
    function selectDisplayMode(value: string): void {
        if (value === 'pixels' || value === 'stitches') {
            onDisplayModeChange(value);
        }
    }

    /** Shows the whole pattern at the center of the view. */
    function fitToView(): void {
        requestedZoom = 1;
        requestedOffset = { x: 0, y: 0 };
    }
</script>

<main class="flex min-h-0 min-w-0 flex-col">
    <!-- Toolbar -->
    <div class="flex h-16 shrink-0 items-center gap-3 border-b bg-card px-5">
        <!-- Tools -->
        <ToggleGroup.Root
            type="single"
            size="lg"
            spacing={1}
            aria-label={m.tools()}
            bind:value={() => tool, selectTool}
        >
            {#each tools as { value, label, Icon } (value)}
                <ToggleGroup.Item
                    {value}
                    aria-label={label}
                    title={label}
                    class="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                    <Icon />
                </ToggleGroup.Item>
            {/each}
        </ToggleGroup.Root>

        <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

        <!-- History -->
        <div class="flex gap-1">
            <Button variant="ghost" size="icon-lg" disabled aria-label={m.undo()} title={m.undo()}><UndoIcon /></Button>
            <Button variant="ghost" size="icon-lg" disabled aria-label={m.redo()} title={m.redo()}><RedoIcon /></Button>
        </div>

        <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

        <!-- Display mode -->
        <ToggleGroup.Root
            type="single"
            variant="outline"
            size="lg"
            aria-label={m.display_mode()}
            bind:value={(): string => displayMode, selectDisplayMode}
        >
            <ToggleGroup.Item value="pixels" class="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <GridIcon />
                {m.display_pixels()}
            </ToggleGroup.Item>
            <ToggleGroup.Item
                value="stitches"
                class="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
            >
                <CrossStitchIcon />
                {m.display_stitches()}
            </ToggleGroup.Item>
        </ToggleGroup.Root>

        <!-- Zoom -->
        <div class="ml-auto flex items-center gap-1">
            <Button
                variant="ghost"
                size="icon-lg"
                disabled={!pattern || zoom <= MIN_ZOOM}
                onclick={() => {
                    changeZoom(-1);
                }}
                aria-label={m.zoom_out()}
                title={m.zoom_out()}
            >
                <ZoomOutIcon />
            </Button>
            <span class="w-14 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button
                variant="ghost"
                size="icon-lg"
                disabled={!pattern || zoom >= maxZoom}
                onclick={() => {
                    changeZoom(1);
                }}
                aria-label={m.zoom_in()}
                title={m.zoom_in()}
            >
                <ZoomInIcon />
            </Button>
            <Button
                variant="ghost"
                size="icon-lg"
                disabled={!pattern}
                onclick={fitToView}
                aria-label={m.zoom_fit()}
                title={m.zoom_fit()}
            >
                <MaximizeIcon />
            </Button>
        </div>
    </div>

    <!-- View -->
    <div class="relative min-h-0 flex-1 overflow-hidden" bind:clientWidth={width} bind:clientHeight={height}>
        {#if pattern}
            <PatternCanvas
                {pattern}
                {width}
                {height}
                {cell}
                {displayMode}
                {offset}
                canPan={tool === 'move'}
                onPan={pan}
                onZoom={changeZoom}
            />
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
