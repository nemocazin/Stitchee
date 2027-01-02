<script lang="ts">
    import CubeIcon from '@lucide/svelte/icons/box';
    import GridIcon from '@lucide/svelte/icons/grid-3x3';
    import ShowSidebarIcon from '@lucide/svelte/icons/panel-left-open';
    import CrossStitchIcon from '@lucide/svelte/icons/x';
    import { prefersReducedMotion } from 'svelte/motion';
    import { slide } from 'svelte/transition';
    import HistoryButtons from './HistoryButtons.svelte';
    import PencilOptions from './PencilOptions.svelte';
    import ToolbarSeparator from './ToolbarSeparator.svelte';
    import ZoomControls from './ZoomControls.svelte';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import type { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import type { Editor } from '$lib/editor/editor.svelte';
    import { OPTIONS_HEIGHT } from '$lib/editor/editorView.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /** Width from which all the buttons fit with the labels of the display modes, in pixels. */
    const MIN_LABELS_WIDTH = 980;

    /**
     * @property display How the app is displayed.
     * @property editor The editor to control.
     * @property onFit Called when the user wants to see the whole pattern.
     * @property project The project to edit.
     */
    type Props = {
        display: DisplayOptions;
        editor: Editor;
        onFit: () => void;
        project: PatternProject;
    };

    const { display, editor, onFit, project }: Props = $props();

    const { history, pattern, pencil } = $derived(project);

    // Width of the toolbar, in pixels.
    let width = $state(MIN_LABELS_WIDTH);
    const isCompact = $derived(width < MIN_LABELS_WIDTH);

    // Same duration as the animation of the sidebar, in milliseconds.
    const slideDuration = $derived.by(() => {
        if (prefersReducedMotion.current) {
            return 0;
        }
        return 200;
    });
</script>

<div
    class={[
        'relative flex min-h-16 shrink-0 items-center border-b bg-card',
        { 'flex-wrap gap-2 p-2': isCompact, 'gap-3 px-5': !isCompact },
    ]}
    bind:clientWidth={width}
>
    <!-- Without any gap here, so that the tools do not jump when the button appears. -->
    <div class="flex items-center">
        <!-- Sidebar -->
        {#if !display.isSidebarVisible}
            <div
                class="flex shrink-0 items-center gap-3 pr-3"
                transition:slide={{ axis: 'x', duration: slideDuration }}
            >
                <IconButton
                    label={m.sidebar_show()}
                    onClick={() => {
                        display.isSidebarVisible = true;
                    }}
                >
                    <ShowSidebarIcon class="size-5" />
                </IconButton>
                <ToolbarSeparator />
            </div>
        {/if}

        <!-- Tools -->
        <ChoiceGroup
            isDisabled={!display.flatMode}
            isIconOnly
            label={m.tools()}
            choices={editor.tools.map(({ icon, key, label, name }) => ({
                icon,
                label: label(),
                shortcut: key.toUpperCase(),
                value: name,
            }))}
            value={editor.tool.name}
            onChange={name => {
                editor.selectTool(name);
            }}
        />
    </div>

    <ToolbarSeparator />

    <!-- Display mode -->
    <ChoiceGroup
        isIconOnly={isCompact}
        label={m.display_mode()}
        choices={[
            { icon: GridIcon, label: m.display_pixels(), value: 'pixels' },
            { icon: CrossStitchIcon, label: m.display_stitches(), value: 'stitches' },
            { icon: CubeIcon, label: m.display_3d(), value: '3d' },
        ]}
        value={display.mode}
        onChange={mode => {
            display.mode = mode;
        }}
    />

    <!-- History and zoom -->
    <div class={['ml-auto flex shrink-0 items-center', { 'gap-1': isCompact, 'gap-3': !isCompact }]}>
        <HistoryButtons {history} />
        <ToolbarSeparator />
        <ZoomControls
            hasPattern={pattern !== undefined}
            {isCompact}
            isFlat={display.flatMode !== undefined}
            {onFit}
            view={editor.view}
        />
    </div>

    <!-- A second row over the view, which keeps its size: the pattern does not move when the row is shown. -->
    {#if pattern && display.flatMode && editor.tool.hasPencilOptions}
        <div
            class={[
                'absolute inset-x-0 top-full z-10 flex items-center border-b bg-card',
                { 'gap-2 px-2': isCompact, 'gap-3 px-5': !isCompact },
            ]}
            style:height="{OPTIONS_HEIGHT}px"
            transition:slide={{ duration: slideDuration }}
        >
            <PencilOptions hasMirror={editor.tool.mirror !== undefined} palette={pattern.palette} {pencil} />
        </div>
    {/if}
</div>
