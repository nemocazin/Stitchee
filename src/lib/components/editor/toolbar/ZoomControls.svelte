<script lang="ts">
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';

    /**
     * @property isCompact True to hide the percentage.
     * @property isDisabled True if there is no pattern to zoom on.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        isCompact: boolean;
        isDisabled: boolean;
        view: EditorView;
    };

    const { isCompact, isDisabled, view }: Props = $props();
</script>

<div class="flex items-center gap-1">
    <IconButton
        isDisabled={isDisabled || !view.canZoomOut}
        label={m.zoom_out()}
        onClick={() => {
            view.changeZoom(-1);
        }}
    >
        <ZoomOutIcon />
    </IconButton>
    {#if !isCompact}
        <span class={['w-14 text-center text-sm tabular-nums', { 'opacity-50': isDisabled }]}>
            {Math.round(view.zoom * 100)}%
        </span>
    {/if}
    <IconButton
        isDisabled={isDisabled || !view.canZoomIn}
        label={m.zoom_in()}
        onClick={() => {
            view.changeZoom(1);
        }}
    >
        <ZoomInIcon />
    </IconButton>
    <IconButton
        {isDisabled}
        label={m.zoom_fit()}
        onClick={() => {
            view.fit();
        }}
    >
        <MaximizeIcon />
    </IconButton>
</div>
