<script lang="ts">
    import EraserIcon from '@lucide/svelte/icons/eraser';
    import HandIcon from '@lucide/svelte/icons/hand';
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import PencilIcon from '@lucide/svelte/icons/pencil';
    import PipetteIcon from '@lucide/svelte/icons/pipette';
    import RedoIcon from '@lucide/svelte/icons/redo-2';
    import UndoIcon from '@lucide/svelte/icons/undo-2';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import PatternCanvas from '$lib/components/pattern-canvas.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Separator } from '$lib/components/ui/separator';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Pattern, PatternShape } from '$lib/pattern';

    const MIN_ZOOM = 0.25;
    const MAX_ZOOM = 8;
    const ZOOM_STEP = 1.25;

    const { pattern, shape }: { pattern: Pattern; shape: PatternShape } = $props();

    // Only "move" has an effect for now: the pattern cannot be edited yet.
    const tools = [
        { value: 'move', label: m.tool_move(), Icon: HandIcon },
        { value: 'draw', label: m.tool_draw(), Icon: PencilIcon },
        { value: 'erase', label: m.tool_erase(), Icon: EraserIcon },
        { value: 'pick', label: m.tool_pick(), Icon: PipetteIcon },
    ];

    let tool = $state('move');
    let zoom = $state(1);
    let offset = $state({ x: 0, y: 0 });

    function changeZoom(direction: 1 | -1) {
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * ZOOM_STEP ** direction));
        // Keeps the same point of the pattern at the center of the view.
        offset = { x: (offset.x * nextZoom) / zoom, y: (offset.y * nextZoom) / zoom };
        zoom = nextZoom;
    }

    function pan(deltaX: number, deltaY: number) {
        offset = { x: offset.x + deltaX, y: offset.y + deltaY };
    }

    function fitToView() {
        zoom = 1;
        offset = { x: 0, y: 0 };
    }
</script>

<main class="flex min-h-0 min-w-0 flex-col">
    <div class="flex h-16 shrink-0 items-center gap-3 border-b bg-card px-5">
        <!-- An empty value means that the active tool was clicked: keep it active. -->
        <ToggleGroup.Root
            type="single"
            size="lg"
            spacing={1}
            aria-label={m.tools()}
            bind:value={
                () => tool,
                value => {
                    if (value) {
                        tool = value;
                    }
                }
            }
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

        <div class="flex gap-1">
            <Button variant="ghost" size="icon-lg" disabled aria-label={m.undo()} title={m.undo()}><UndoIcon /></Button>
            <Button variant="ghost" size="icon-lg" disabled aria-label={m.redo()} title={m.redo()}><RedoIcon /></Button>
        </div>

        <div class="ml-auto flex items-center gap-1">
            <Button
                variant="ghost"
                size="icon-lg"
                disabled={zoom <= MIN_ZOOM}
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
                disabled={zoom >= MAX_ZOOM}
                onclick={() => {
                    changeZoom(1);
                }}
                aria-label={m.zoom_in()}
                title={m.zoom_in()}
            >
                <ZoomInIcon />
            </Button>
            <Button variant="ghost" size="icon-lg" onclick={fitToView} aria-label={m.zoom_fit()} title={m.zoom_fit()}>
                <MaximizeIcon />
            </Button>
        </div>
    </div>

    <div class="min-h-0 flex-1">
        <PatternCanvas {pattern} {shape} {zoom} {offset} canPan={tool === 'move'} onPan={pan} onZoom={changeZoom} />
    </div>
</main>
