<script lang="ts">
    import AppSidebar from '$lib/components/sidebar/AppSidebar.svelte';
    import ColorPanel from '$lib/components/colors/ColorPanel.svelte';
    import PatternEditor from '$lib/components/editor/PatternEditor.svelte';
    import { createPattern, getDefaultResolution } from '$lib/pattern/creation/createPattern';
    import type { DisplayMode, PatternShape } from '$lib/pattern/pattern';

    // Settings chosen in the sidebar.
    let image = $state.raw<ImageBitmap>();
    let resolution = $state(100);
    let maxColors = $state(20);
    let shape = $state<PatternShape>('square');

    // Kept here so that it does not change with the image.
    let displayMode = $state<DisplayMode>('stitches');

    // The pattern is created again each time a setting changes.
    const result = $derived(image && createPattern(image, resolution, shape, maxColors));
    const pattern = $derived(result?.unwrapOr(undefined));
    const error = $derived(
        result?.match(
            () => undefined,
            reason => reason,
        ),
    );

    /**
     * Changes the resolution of the pattern.
     * @param newResolution The resolution, from 0 to 100.
     */
    function handleResolutionChange(newResolution: number): void {
        resolution = newResolution;
    }

    /**
     * Changes the maximum number of colors of the pattern.
     * @param newMaxColors The maximum number of colors.
     */
    function handleMaxColorsChange(newMaxColors: number): void {
        maxColors = newMaxColors;
    }

    /**
     * Changes the shape of the pattern.
     * @param newShape The shape of the pattern.
     */
    function handleShapeChange(newShape: PatternShape): void {
        shape = newShape;
    }

    /**
     * Changes how the pattern is displayed.
     * @param newDisplayMode The display mode.
     */
    function handleDisplayModeChange(newDisplayMode: DisplayMode): void {
        displayMode = newDisplayMode;
    }

    /**
     * Replaces the current image.
     * @param newImage The imported image.
     */
    function handleImageLoad(newImage: ImageBitmap): void {
        const previousImage = image;
        image = newImage;
        resolution = getDefaultResolution(newImage);

        // Free the memory of the previous image, now that it is no longer used.
        previousImage?.close();
    }
</script>

<div class="grid h-screen grid-cols-[20rem_minmax(0,1fr)_20rem] grid-rows-[minmax(0,1fr)]">
    <AppSidebar
        hasImage={image !== undefined}
        {maxColors}
        {pattern}
        {resolution}
        {shape}
        onImageLoad={handleImageLoad}
        onMaxColorsChange={handleMaxColorsChange}
        onResolutionChange={handleResolutionChange}
        onShapeChange={handleShapeChange}
    />
    <!-- A new image starts with a new view. -->
    {#key image}
        <PatternEditor {displayMode} {error} {pattern} onDisplayModeChange={handleDisplayModeChange} />
    {/key}
    <ColorPanel {pattern} />
</div>
