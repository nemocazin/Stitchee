<script lang="ts">
    import type { ZoomDirection } from './editorTypes';
    import type { EditorView } from './editorView.svelte';
    import { createPatternImages } from '$lib/pattern/drawing/createPatternImages';
    import { drawPattern } from '$lib/pattern/drawing/drawPattern';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { DisplayMode, Pattern } from '$lib/pattern/pattern';

    /**
     * @property canPan True if dragging moves the pattern.
     * @property displayMode How the pattern is displayed.
     * @property pattern The pattern to draw.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        canPan: boolean;
        displayMode: DisplayMode;
        pattern: Pattern;
        view: EditorView;
    };

    const { canPan, displayMode, pattern, view }: Props = $props();

    let canvas: HTMLCanvasElement;
    let pixelRatio = $state(1);
    let isPanning = $state(false);

    // The images only depend on the pattern, so they are kept when it is moved or resized.
    const images = $derived(createPatternImages(pattern));

    // Draw the pattern again each time it changes, or is moved or resized.
    $effect(() => {
        const { cell, height, offset, width } = view;
        drawPattern(canvas, pattern, images, {
            cell,
            displayMode,
            height,
            pixelRatio,
            width,
            x: (width - pattern.columns * cell) / 2 + offset.x,
            y: (height - pattern.rows * cell) / 2 + offset.y,
        });
    });

    /**
     * Starts moving the pattern.
     * @param event The event of the pressed pointer.
     */
    function handlePointerDown(event: PointerEvent): void {
        if (canPan && event.button === 0) {
            // Keep receiving the events when the pointer leaves the canvas.
            canvas.setPointerCapture(event.pointerId);
            isPanning = true;
        }
    }

    /**
     * Moves the pattern along with the pointer.
     * @param event The event of the moved pointer.
     */
    function handlePointerMove(event: PointerEvent): void {
        if (isPanning) {
            view.pan(event.movementX, event.movementY);
        }
    }

    /** Stops moving the pattern. */
    function stopPanning(): void {
        isPanning = false;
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
    class={[
        'absolute inset-0 size-full touch-none',
        { 'cursor-grab': canPan && !isPanning, 'cursor-grabbing': isPanning },
    ]}
    aria-label={m.canvas_label()}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={stopPanning}
    onpointercancel={stopPanning}
    onwheel={handleWheel}
></canvas>
