<script lang="ts">
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';

    /**
     * @property hasPattern False if there is nothing to zoom on.
     * @property isCompact True to hide the percentage.
     * @property isFlat False if the pattern is in 3D, where the zoom only works with the mouse.
     * @property onFit Called when the user wants to see the whole pattern.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        hasPattern: boolean;
        isCompact: boolean;
        isFlat: boolean;
        onFit: () => void;
        view: EditorView;
    };

    const { hasPattern, isCompact, isFlat, onFit, view }: Props = $props();

    const canZoom = $derived(hasPattern && isFlat);
</script>

<div class="flex items-center gap-1">
    <IconButton
        isDisabled={!canZoom || !view.canZoomOut}
        label={m.zoom_out()}
        onClick={() => {
            view.changeZoom(-1);
        }}
    >
        <ZoomOutIcon />
    </IconButton>
    {#if !isCompact}
        <span class={['w-14 text-center text-sm tabular-nums', { 'opacity-50': !canZoom }]}>
            {Math.round(view.zoom * 100)}%
        </span>
    {/if}
    <IconButton
        isDisabled={!canZoom || !view.canZoomIn}
        label={m.zoom_in()}
        onClick={() => {
            view.changeZoom(1);
        }}
    >
        <ZoomInIcon />
    </IconButton>
    <IconButton isDisabled={!hasPattern} label={m.zoom_fit()} onClick={onFit}>
        <MaximizeIcon />
    </IconButton>
</div>
