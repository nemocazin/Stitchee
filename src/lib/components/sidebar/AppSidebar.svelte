<script lang="ts">
    import CircleIcon from '@lucide/svelte/icons/circle';
    import DownloadIcon from '@lucide/svelte/icons/download';
    import FlowerIcon from '@lucide/svelte/icons/flower-2';
    import SquareIcon from '@lucide/svelte/icons/square';
    import { version } from '$app/environment';
    import ImageDropzone from './ImageDropzone.svelte';
    import ThemeToggle from './ThemeToggle.svelte';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Slider } from '$lib/components/ui/slider';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Pattern } from '$lib/pattern/pattern';
    import type { PatternSettings } from '$lib/project/patternProject.svelte';

    // Limits of the slider of the colors.
    const MIN_COLORS = 2;
    const MAX_COLORS = 60;

    /**
     * @property onSettingsChange Called with the settings that are changed.
     * @property pattern The current pattern, or undefined if there is none.
     * @property settings The settings of the pattern.
     */
    type Props = {
        onSettingsChange: (change: Partial<PatternSettings>) => void;
        pattern: Pattern | undefined;
        settings: PatternSettings;
    };

    const { onSettingsChange, pattern, settings }: Props = $props();

    const { fileName, image, maxColors, resolution, shape } = $derived(settings);

    /**
     * Changes the resolution of the pattern.
     * @param newResolution The resolution, from 0 to 100.
     */
    function handleResolutionChange(newResolution: number): void {
        onSettingsChange({ resolution: newResolution });
    }

    /**
     * Changes the maximum number of colors of the pattern.
     * @param newMaxColors The maximum number of colors.
     */
    function handleMaxColorsChange(newMaxColors: number): void {
        onSettingsChange({ maxColors: newMaxColors });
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
            <ImageDropzone
                {fileName}
                onLoad={(newImage, newFileName) => {
                    onSettingsChange({ fileName: newFileName, image: newImage });
                }}
            />
        </section>

        <!-- Resolution -->
        <section class="flex flex-col gap-4">
            <div class="flex items-baseline justify-between">
                <h2 class="text-sm font-medium">{m.resolution()}</h2>
                <span class="text-sm text-muted-foreground tabular-nums">{resolution}%</span>
            </div>
            <Slider
                type="single"
                bind:value={() => resolution, handleResolutionChange}
                min={0}
                max={100}
                step={1}
                disabled={!image}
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
                bind:value={() => maxColors, handleMaxColorsChange}
                min={MIN_COLORS}
                max={MAX_COLORS}
                step={1}
                disabled={!image}
                aria-label={m.max_colors()}
            />
        </section>

        <!-- Shape -->
        <section class="flex flex-col gap-3">
            <h2 class="text-sm font-medium">{m.shape()}</h2>
            <ChoiceGroup
                isFullWidth
                label={m.shape()}
                choices={[
                    { icon: CircleIcon, label: m.shape_circle(), value: 'circle' },
                    { icon: SquareIcon, label: m.shape_square(), value: 'square' },
                ]}
                value={shape}
                onChange={newShape => {
                    onSettingsChange({ shape: newShape });
                }}
            />
        </section>

        <!-- Export -->
        <Button size="lg" class="h-11 shrink-0">
            <DownloadIcon />
            {m.export()}
        </Button>
    </div>

    <footer class="shrink-0 border-t px-5 py-3 text-xs text-muted-foreground">{m.version({ version })}</footer>
</aside>
