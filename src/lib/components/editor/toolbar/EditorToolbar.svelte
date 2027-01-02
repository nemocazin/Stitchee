<script lang="ts">
    import CubeIcon from '@lucide/svelte/icons/box';
    import GridIcon from '@lucide/svelte/icons/grid-3x3';
    import ShowSidebarIcon from '@lucide/svelte/icons/panel-left-open';
    import CrossStitchIcon from '@lucide/svelte/icons/x';
    import { prefersReducedMotion } from 'svelte/motion';
    import { slide } from 'svelte/transition';
    import HistoryButtons from './HistoryButtons.svelte';
    import PencilOptions from './PencilOptions.svelte';
    import ZoomControls from './ZoomControls.svelte';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { Separator } from '$lib/components/ui/separator';
    import type { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import type { Editor } from '$lib/editor/editor.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /** Width from which all the buttons fit with the labels of the display modes, in pixels. */
    const MIN_LABELS_WIDTH = 1220;

    /**
     * @property display How the app is displayed.
     * @property editor The editor to control.
     * @property project The project to edit.
     */
    type Props = {
        display: DisplayOptions;
        editor: Editor;
        project: PatternProject;
    };

    const { display, editor, project }: Props = $props();

    const { history, pattern, pencil } = $derived(project);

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
                transition:slide={{ axis: 'x', duration: sidebarDuration }}
            >
                <IconButton
                    label={m.sidebar_show()}
                    onClick={() => {
                        display.isSidebarVisible = true;
                    }}
                >
                    <ShowSidebarIcon class="size-5" />
                </IconButton>
                <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />
            </div>
        {/if}

        <!-- Tools -->
        <ChoiceGroup
            isDisabled={!display.flatMode}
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

    <!-- Placed after the other buttons, so that they do not move when another tool is selected.
        Without enough space, it is a second row over the view, which keeps its size. -->
    {#if pattern && display.flatMode && editor.tool.hasPencilOptions}
        {#if !isCompact}
            <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />
        {/if}
        <div
            class={[
                'flex items-center',
                {
                    'absolute inset-x-0 top-full z-10 h-12 gap-2 border-b bg-card px-2': isCompact,
                    'min-w-0 flex-1 gap-3': !isCompact,
                },
            ]}
        >
            <PencilOptions hasMirror={editor.tool.mirror !== undefined} palette={pattern.palette} {pencil} />
        </div>
    {/if}

    <!-- History and zoom -->
    <div class={['ml-auto flex shrink-0 items-center', { 'gap-1': isCompact, 'gap-3': !isCompact }]}>
        <HistoryButtons {history} />
        <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />
        <ZoomControls {isCompact} isDisabled={!pattern || !display.flatMode} view={editor.view} />
    </div>
</div>
