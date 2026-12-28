<script lang="ts">
    import type { Pattern, PatternShape } from '$lib/pattern';
    import { m } from '$lib/generated/paraglide/messages.js';

    // The fabric keeps the same colors in dark mode, so that threads always look the same.
    const FABRIC_COLOR = '#fffdfb';
    const GRID_COLOR = 'rgb(120 70 85 / 0.14)';
    const GRID_BOLD_COLOR = 'rgb(120 70 85 / 0.38)';
    const FRAME_COLOR = '#e3a5b3';
    const MARGIN = 40;

    interface Props {
        pattern: Pattern;
        shape: PatternShape;
        /** Zoom level, 1 being the pattern fitted to the view. */
        zoom: number;
        /** Position of the pattern relative to the center of the view, in pixels. */
        offset: { x: number; y: number };
        canPan: boolean;
        onPan: (deltaX: number, deltaY: number) => void;
        onZoom: (direction: 1 | -1) => void;
    }

    const { pattern, shape, zoom, offset, canPan, onPan, onZoom }: Props = $props();

    let canvas: HTMLCanvasElement;
    let width = $state(0);
    let height = $state(0);
    let pixelRatio = $state(1);
    let isPanning = $state(false);

    function traceFabric(context: CanvasRenderingContext2D, side: number) {
        context.beginPath();
        if (shape === 'circle') {
            context.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
        } else {
            context.rect(0, 0, side, side);
        }
    }

    function drawGrid(context: CanvasRenderingContext2D, side: number, cell: number) {
        for (let line = 0; line <= pattern.size; line++) {
            const isBold = line % 10 === 0;
            // Thin lines would blend together when the stitches are too small.
            if (isBold || cell >= 5) {
                context.strokeStyle = isBold ? GRID_BOLD_COLOR : GRID_COLOR;
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(line * cell, 0);
                context.lineTo(line * cell, side);
                context.moveTo(0, line * cell);
                context.lineTo(side, line * cell);
                context.stroke();
            }
        }
    }

    function drawStitches(context: CanvasRenderingContext2D, cell: number) {
        const inset = cell * 0.2;
        context.lineWidth = cell * 0.3;
        context.lineCap = 'round';

        // One path per color is much faster than one path per stitch.
        pattern.palette.forEach((color, colorIndex) => {
            context.strokeStyle = color.hex;
            context.beginPath();
            pattern.stitches.forEach((stitch, index) => {
                if (stitch !== colorIndex) {
                    return;
                }
                const left = (index % pattern.size) * cell;
                const top = Math.floor(index / pattern.size) * cell;
                context.moveTo(left + inset, top + inset);
                context.lineTo(left + cell - inset, top + cell - inset);
                context.moveTo(left + cell - inset, top + inset);
                context.lineTo(left + inset, top + cell - inset);
            });
            context.stroke();
        });
    }

    $effect(() => {
        const context = canvas.getContext('2d');
        if (!context || width === 0 || height === 0) {
            return;
        }

        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);

        const side = Math.max(1, Math.min(width, height) - MARGIN * 2) * zoom;
        const cell = side / pattern.size;

        context.scale(pixelRatio, pixelRatio);
        context.translate((width - side) / 2 + offset.x, (height - side) / 2 + offset.y);

        context.save();
        traceFabric(context, side);
        context.fillStyle = FABRIC_COLOR;
        context.fill();
        context.clip();
        drawGrid(context, side, cell);
        drawStitches(context, cell);
        context.restore();

        traceFabric(context, side);
        context.strokeStyle = FRAME_COLOR;
        context.lineWidth = shape === 'circle' ? 10 : 2;
        context.stroke();
    });

    function handlePointerDown(event: PointerEvent) {
        if (canPan && event.button === 0) {
            canvas.setPointerCapture(event.pointerId);
            isPanning = true;
        }
    }

    function stopPanning() {
        isPanning = false;
    }

    function handlePointerMove(event: PointerEvent) {
        if (isPanning) {
            onPan(event.movementX, event.movementY);
        }
    }
</script>

<svelte:window bind:devicePixelRatio={pixelRatio} />

<div class="relative size-full overflow-hidden" bind:clientWidth={width} bind:clientHeight={height}>
    <canvas
        bind:this={canvas}
        class={['absolute inset-0 size-full touch-none', canPan && (isPanning ? 'cursor-grabbing' : 'cursor-grab')]}
        aria-label={m.canvas_label()}
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={stopPanning}
        onpointercancel={stopPanning}
        onwheel={event => {
            event.preventDefault();
            if (event.deltaY !== 0) {
                onZoom(event.deltaY < 0 ? 1 : -1);
            }
        }}
    ></canvas>
</div>
