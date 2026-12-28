<script lang="ts">
    import CircleIcon from '@lucide/svelte/icons/circle';
    import DownloadIcon from '@lucide/svelte/icons/download';
    import FlowerIcon from '@lucide/svelte/icons/flower-2';
    import SquareIcon from '@lucide/svelte/icons/square';
    import { version } from '$app/environment';
    import ImageDropzone from './ImageDropzone.svelte';
    import ThemeToggle from './ThemeToggle.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Slider } from '$lib/components/ui/slider';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Pattern, PatternShape } from '$lib/pattern/pattern';

    // Limits of the slider of the colors.
    const MIN_COLORS = 2;
    const MAX_COLORS = 60;

    /**
     * @property hasImage True if an image has been imported.
     * @property maxColors The maximum number of colors of the pattern.
     * @property onImageLoad Called with each imported image.
     * @property onMaxColorsChange Called when the maximum number of colors is changed.
     * @property onResolutionChange Called when the resolution is changed.
     * @property onShapeChange Called when the shape is changed.
     * @property pattern The current pattern, or undefined if there is none.
     * @property resolution The resolution of the pattern, from 0 to 100.
     * @property shape The shape of the pattern.
     */
    type Props = {
        hasImage: boolean;
        maxColors: number;
        onImageLoad: (image: ImageBitmap) => void;
        onMaxColorsChange: (maxColors: number) => void;
        onResolutionChange: (resolution: number) => void;
        onShapeChange: (shape: PatternShape) => void;
        pattern: Pattern | undefined;
        resolution: number;
        shape: PatternShape;
    };

    const {
        hasImage,
        maxColors,
        onImageLoad,
        onMaxColorsChange,
        onResolutionChange,
        onShapeChange,
        pattern,
        resolution,
        shape,
    }: Props = $props();

    /**
     * Changes the shape of the pattern.
     * @details The value is empty when the active button is clicked: it is ignored to keep the button active.
     * @param value The value of the clicked button.
     */
    function handleShapeChange(value: string): void {
        if (value === 'circle' || value === 'square') {
            onShapeChange(value);
        }
    }
</script>

<aside class="flex min-h-0 flex-col border-r bg-card text-card-foreground">
    <header class="flex h-16 shrink-0 items-center gap-2.5 border-b px-5">
        <FlowerIcon class="size-6 text-ring" />
        <h1 class="flex-1 text-lg font-semibold tracking-tight">{m.app_name()}</h1>
        <ThemeToggle />
    </header>

    <div class="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-5">
        <!-- Import -->
        <section class="flex flex-col gap-3">
            <h2 class="text-sm font-medium">{m.import_title()}</h2>
            <ImageDropzone onLoad={onImageLoad} />
        </section>

        <!-- Resolution -->
        <section class="flex flex-col gap-4">
            <div class="flex items-baseline justify-between">
                <h2 class="text-sm font-medium">{m.resolution()}</h2>
                <span class="text-sm text-muted-foreground tabular-nums">{resolution}%</span>
            </div>
            <Slider
                type="single"
                bind:value={() => resolution, onResolutionChange}
                min={0}
                max={100}
                step={1}
                disabled={!hasImage}
                aria-label={m.resolution()}
            />
            {#if pattern}
                <p class="text-xs text-muted-foreground tabular-nums">
                    {m.resolution_size({ columns: pattern.columns, rows: pattern.rows })}
                </p>
            {/if}
        </section>

        <!-- Colors -->
        <section class="flex flex-col gap-4">
            <div class="flex items-baseline justify-between">
                <h2 class="text-sm font-medium">{m.max_colors()}</h2>
                <span class="text-sm text-muted-foreground tabular-nums">{maxColors}</span>
            </div>
            <Slider
                type="single"
                bind:value={() => maxColors, onMaxColorsChange}
                min={MIN_COLORS}
                max={MAX_COLORS}
                step={1}
                disabled={!hasImage}
                aria-label={m.max_colors()}
            />
        </section>

        <!-- Shape -->
        <section class="flex flex-col gap-3">
            <h2 class="text-sm font-medium">{m.shape()}</h2>
            <ToggleGroup.Root
                type="single"
                variant="outline"
                size="lg"
                class="w-full"
                aria-label={m.shape()}
                bind:value={(): string => shape, handleShapeChange}
            >
                <ToggleGroup.Item
                    value="circle"
                    class="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                    <CircleIcon />
                    {m.shape_circle()}
                </ToggleGroup.Item>
                <ToggleGroup.Item
                    value="square"
                    class="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                    <SquareIcon />
                    {m.shape_square()}
                </ToggleGroup.Item>
            </ToggleGroup.Root>
        </section>

        <!-- Export -->
        <Button size="lg" class="h-11 shrink-0">
            <DownloadIcon />
            {m.export()}
        </Button>
    </div>

    <footer class="shrink-0 border-t px-5 py-3 text-xs text-muted-foreground">{m.version({ version })}</footer>
</aside>
