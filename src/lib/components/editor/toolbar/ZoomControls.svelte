<script lang="ts">
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';

    /**
     * @property isDisabled True if there is no pattern to zoom on.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        isDisabled: boolean;
        view: EditorView;
    };

    const { isDisabled, view }: Props = $props();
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
    <span class="w-14 text-center text-sm tabular-nums">{Math.round(view.zoom * 100)}%</span>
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
