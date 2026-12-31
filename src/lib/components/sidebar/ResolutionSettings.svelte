<script lang="ts">
    import { clamp } from '$lib/clamp';
    import NumberField from '$lib/components/shared/NumberField.svelte';
    import { Slider } from '$lib/components/ui/slider';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { formatNumber } from '$lib/i18n.svelte';
    import type { PatternSize } from '$lib/pattern/creation/patternSize';
    import { getSettingsSize, getSizeLimits, resizeSide, type PatternSettings } from '$lib/project/patternSettings';

    // Limits of the slider without an image, in stitches. Larger sizes can be typed.
    const MIN_SLIDER_SIZE = 10;
    const MAX_SLIDER_SIZE = 200;

    /**
     * @property onSettingsChange Called with the settings that are changed.
     * @property settings The settings of the pattern.
     */
    type Props = {
        onSettingsChange: (change: Partial<PatternSettings>) => void;
        settings: PatternSettings;
    };

    const { onSettingsChange, settings }: Props = $props();

    const { image, resolution } = $derived(settings);
    const size = $derived(getSettingsSize(settings));
    const limits = $derived(getSizeLimits(settings));

    // A typed size can be out of the limits of the slider.
    const blankSize = $derived(clamp(Math.max(size.columns, size.rows), MIN_SLIDER_SIZE, MAX_SLIDER_SIZE));

    /**
     * Changes the resolution of the image.
     * @param newResolution The resolution, from 0 to 100.
     */
    function handleResolutionChange(newResolution: number): void {
        onSettingsChange({ resolution: newResolution });
    }

    /**
     * Gives the same size to both sides of the blank pattern.
     * @param newSize The number of stitches on each side.
     */
    function handleBlankSizeChange(newSize: number): void {
        onSettingsChange({ blankColumns: newSize, blankRows: newSize });
    }

    /**
     * Changes a side of the pattern.
     * @param side The side to change.
     * @param count The number of stitches.
     */
    function handleSideChange(side: keyof PatternSize, count: number): void {
        onSettingsChange(resizeSide(settings, side, count));
    }
</script>

<section class="flex flex-col gap-4">
    <div class="flex items-baseline justify-between">
        <h2 class="text-sm font-medium">{m.resolution()}</h2>
        {#if image}
            <!-- A typed size rarely gives a round percentage. -->
            <span class="text-sm text-muted-foreground tabular-nums">
                {formatNumber(Math.round(resolution * 10) / 10)}%
            </span>
        {/if}
    </div>

    {#if image}
        <Slider
            type="single"
            bind:value={() => Math.round(resolution), handleResolutionChange}
            min={0}
            max={100}
            step={1}
            aria-label={m.resolution()}
        />
    {:else}
        <Slider
            type="single"
            bind:value={() => blankSize, handleBlankSizeChange}
            min={MIN_SLIDER_SIZE}
            max={MAX_SLIDER_SIZE}
            step={1}
            aria-label={m.resolution()}
        />
    {/if}

    <!-- Size in stitches -->
    <div class="flex items-center gap-3">
        <NumberField
            label={m.resolution_width()}
            max={limits.max.columns}
            min={limits.min}
            value={size.columns}
            onChange={count => {
                handleSideChange('columns', count);
            }}
        />
        <span class="text-sm text-muted-foreground" aria-hidden="true">×</span>
        <NumberField
            label={m.resolution_height()}
            max={limits.max.rows}
            min={limits.min}
            value={size.rows}
            onChange={count => {
                handleSideChange('rows', count);
            }}
        />
    </div>
</section>
