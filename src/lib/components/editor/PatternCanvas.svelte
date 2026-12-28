<script lang="ts">
    import type { Point, ZoomDirection } from './editorTypes';
    import { drawPattern } from '$lib/pattern/drawPattern';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { DisplayMode, Pattern } from '$lib/pattern/pattern';

    /**
     * @property canPan True if dragging moves the pattern.
     * @property cell The size of a stitch, in pixels.
     * @property displayMode How the pattern is displayed.
     * @property height The height of the view, in pixels.
     * @property offset The position of the center of the pattern.
     * @property onPan Called with the distance to move the pattern by.
     * @property onZoom Called with the point that must stay at the same place.
     * @property pattern The pattern to draw.
     * @property width The width of the view, in pixels.
     */
    type Props = {
        canPan: boolean;
        cell: number;
        displayMode: DisplayMode;
        height: number;
        offset: Point;
        onPan: (deltaX: number, deltaY: number) => void;
        onZoom: (direction: ZoomDirection, point: Point) => void;
        pattern: Pattern;
        width: number;
    };

    const { canPan, cell, displayMode, height, offset, onPan, onZoom, pattern, width }: Props = $props();

    let canvas: HTMLCanvasElement;
    let pixelRatio = $state(1);
    let isPanning = $state(false);

    // Draw the pattern again each time it changes, or is moved or resized.
    $effect(() => {
        drawPattern(canvas, pattern, {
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
            onPan(event.movementX, event.movementY);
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
        onZoom(direction, { x: event.offsetX - width / 2, y: event.offsetY - height / 2 });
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
