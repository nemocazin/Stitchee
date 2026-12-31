<script lang="ts">
    import GridIcon from '@lucide/svelte/icons/grid-3x3';
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import ShowSidebarIcon from '@lucide/svelte/icons/panel-left-open';
    import RedoIcon from '@lucide/svelte/icons/redo-2';
    import UndoIcon from '@lucide/svelte/icons/undo-2';
    import CrossStitchIcon from '@lucide/svelte/icons/x';
    import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
    import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
    import type { Snippet } from 'svelte';
    import { prefersReducedMotion } from 'svelte/motion';
    import { slide } from 'svelte/transition';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Separator } from '$lib/components/ui/separator';
    import type { Editor } from '$lib/editor/editor.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { DisplayMode } from '$lib/pattern/pattern';
    import type { EditHistory } from '$lib/project/editHistory.svelte';

    /** Width from which all the buttons fit with the labels of the display modes, in pixels. */
    const MIN_LABELS_WIDTH = 1100;

    /**
     * @property displayMode How the pattern is displayed.
     * @property editor The editor to control.
     * @property hasPattern True if there is a pattern in the editor.
     * @property history The edits of the pattern.
     * @property onDisplayModeChange Called when the display mode is changed.
     * @property onSidebarShow Called to show the sidebar, or undefined if it is already visible.
     * @property toolOptions The options of the selected tool, shown after the display mode.
     */
    type Props = {
        displayMode: DisplayMode;
        editor: Editor;
        hasPattern: boolean;
        history: EditHistory;
        onDisplayModeChange: (displayMode: DisplayMode) => void;
        onSidebarShow: (() => void) | undefined;
        toolOptions: Snippet;
    };

    const { displayMode, editor, hasPattern, history, onDisplayModeChange, onSidebarShow, toolOptions }: Props =
        $props();

    const { view } = $derived(editor);

    // Width of the toolbar, in pixels.
    let width = $state(MIN_LABELS_WIDTH);
    const isCompact = $derived(width < MIN_LABELS_WIDTH);

    // Same duration as the animation of the sidebar, in milliseconds.
    const sidebarDuration = $derived.by(() => {
        if (prefersReducedMotion.current) {
            return 0;
        }
        return 200;
    });
</script>

<div
    class={['flex h-16 shrink-0 items-center border-b bg-card', { 'gap-2 px-3': isCompact, 'gap-3 px-5': !isCompact }]}
    bind:clientWidth={width}
>
    <!-- Without any gap here, so that the tools do not jump when the button appears. -->
    <div class="flex items-center">
        <!-- Sidebar -->
        {#if onSidebarShow}
            <div
                class="flex shrink-0 items-center gap-3 pr-3"
                transition:slide={{ axis: 'x', duration: sidebarDuration }}
            >
                <Button
                    variant="ghost"
                    size="icon-lg"
                    onclick={onSidebarShow}
                    aria-label={m.sidebar_show()}
                    title={m.sidebar_show()}
                >
                    <ShowSidebarIcon class="size-5" />
                </Button>
                <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />
            </div>
        {/if}

        <!-- Tools -->
        <ChoiceGroup
            isIconOnly
            label={m.tools()}
            choices={editor.tools.map(({ icon, label, name }) => ({ icon, label: label(), value: name }))}
            value={editor.tool.name}
            onChange={name => {
                editor.selectTool(name);
            }}
        />
    </div>

    <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

    <!-- History -->
    <div class="flex gap-1">
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!history.canUndo}
            onclick={() => {
                history.undo();
            }}
            aria-label={m.undo()}
            title={m.undo()}
        >
            <UndoIcon />
        </Button>
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!history.canRedo}
            onclick={() => {
                history.redo();
            }}
            aria-label={m.redo()}
            title={m.redo()}
        >
            <RedoIcon />
        </Button>
    </div>

    <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

    <!-- Display mode -->
    <ChoiceGroup
        isIconOnly={isCompact}
        label={m.display_mode()}
        choices={[
            { icon: GridIcon, label: m.display_pixels(), value: 'pixels' },
            { icon: CrossStitchIcon, label: m.display_stitches(), value: 'stitches' },
        ]}
        value={displayMode}
        onChange={onDisplayModeChange}
    />

    <!-- Placed after the other buttons, so that they do not move when another tool is selected. -->
    {@render toolOptions()}

    <!-- Zoom -->
    <div class="ml-auto flex items-center gap-1">
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern || !view.canZoomOut}
            onclick={() => {
                view.changeZoom(-1);
            }}
            aria-label={m.zoom_out()}
            title={m.zoom_out()}
        >
            <ZoomOutIcon />
        </Button>
        <span class="w-14 text-center text-sm tabular-nums">{Math.round(view.zoom * 100)}%</span>
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern || !view.canZoomIn}
            onclick={() => {
                view.changeZoom(1);
            }}
            aria-label={m.zoom_in()}
            title={m.zoom_in()}
        >
            <ZoomInIcon />
        </Button>
        <Button
            variant="ghost"
            size="icon-lg"
            disabled={!hasPattern}
            onclick={() => {
                view.fit();
            }}
            aria-label={m.zoom_fit()}
            title={m.zoom_fit()}
        >
            <MaximizeIcon />
        </Button>
    </div>
</div>
