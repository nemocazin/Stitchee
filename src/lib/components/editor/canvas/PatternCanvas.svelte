<script lang="ts">
    import { mode } from 'mode-watcher';
    import MirrorOverlay from './MirrorOverlay.svelte';
    import RulerOverlay from './RulerOverlay.svelte';
    import SelectionMarquee from './SelectionMarquee.svelte';
    import type { Editor } from '$lib/editor/editor.svelte';
    import type { ZoomDirection } from '$lib/editor/editorTypes';
    import type { ToolPointer } from '$lib/editor/tools/editorTool';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { createPatternImages } from '$lib/pattern/drawing/createPatternImages';
    import { drawPattern } from '$lib/pattern/drawing/drawPattern';
    import { FRAME_COLORS } from '$lib/pattern/drawing/fabricColors';
    import { createSelectionOutline } from '$lib/pattern/drawing/selectionOutline';
    import type { DisplayMode, Pattern } from '$lib/pattern/pattern';

    /**
     * @property displayMode How the pattern is displayed.
     * @property editor The editor whose tools are used on the pattern.
     * @property pattern The pattern to draw.
     * @property selectedCells The positions of the selected cells.
     */
    type Props = {
        displayMode: DisplayMode;
        editor: Editor;
        pattern: Pattern;
        selectedCells: number[];
    };

    const { displayMode, editor, pattern, selectedCells }: Props = $props();

    const { currentTool, view } = $derived(editor);

    let canvas: HTMLCanvasElement;
    let pixelRatio = $state(1);

    // The images only depend on the pattern, so they are kept when it is moved or resized.
    const images = $derived(createPatternImages(pattern));
    const selectionOutline = $derived(createSelectionOutline(selectedCells, pattern.columns));

    // Draw the pattern again each time it changes, or is moved or resized, and when the theme changes.
    $effect(() => {
        const { cell, height, origin, width } = view;
        const frameColor = FRAME_COLORS[mode.current ?? 'light'];
        const patternView = { cell, displayMode, frameColor, height, pixelRatio, width, x: origin.x, y: origin.y };
        drawPattern(canvas, pattern, images, patternView, selectionOutline);
    });

    /**
     * Reads the state of the pointer.
     * @param event The event of the pointer.
     * @returns The state to give to the tools.
     */
    function readPointer(event: PointerEvent): ToolPointer {
        return {
            isCommandPressed: event.ctrlKey || event.metaKey,
            isShiftPressed: event.shiftKey,
            movement: { x: event.movementX, y: event.movementY },
            point: { x: event.offsetX, y: event.offsetY },
        };
    }

    /**
     * Starts to use a tool. The middle button is ignored.
     * @param event The event of the pressed pointer.
     */
    function handlePointerDown(event: PointerEvent): void {
        const isRightButton = event.button === 2;
        if (event.button === 0 || isRightButton) {
            // Keep receiving the events when the pointer leaves the canvas.
            canvas.setPointerCapture(event.pointerId);
            editor.press(readPointer(event), isRightButton);
        }
    }

    /**
     * Zooms on the point under the pointer.
     * @param event The event of the wheel.
     */
    function handleWheel(event: WheelEvent): void {
        event.preventDefault();

        // The wheel can also be horizontal.
        if (event.deltaY === 0) {
            return;
        }

        let direction: ZoomDirection = 1;
        if (event.deltaY > 0) {
            direction = -1;
        }
        view.changeZoom(direction, { x: event.offsetX - view.width / 2, y: event.offsetY - view.height / 2 });
    }
</script>

<svelte:window bind:devicePixelRatio={pixelRatio} />

<canvas
    bind:this={canvas}
    class="absolute inset-0 size-full touch-none"
    style:cursor={currentTool.cursor}
    aria-label={m.canvas_label()}
    oncontextmenu={event => {
        event.preventDefault();
    }}
    onpointerdown={handlePointerDown}
    onpointermove={event => {
        editor.move(readPointer(event));
    }}
    onpointerleave={() => {
        editor.leave();
    }}
    onpointerup={() => {
        editor.release();
    }}
    onpointercancel={() => {
        editor.cancel();
    }}
    onwheel={handleWheel}
></canvas>

{#if currentTool.area}
    <SelectionMarquee area={currentTool.area} {view} />
{/if}

<!-- They stay visible while the right button moves the pattern. -->
{#if editor.tool.mirror}
    <MirrorOverlay mirror={editor.tool.mirror} size={pattern} {view} />
{/if}
{#if editor.tool.measure}
    <RulerOverlay measure={editor.tool.measure} {view} />
{/if}
