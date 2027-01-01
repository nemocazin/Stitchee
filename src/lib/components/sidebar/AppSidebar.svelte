<script lang="ts">
    import CircleIcon from '@lucide/svelte/icons/circle';
    import FlowerIcon from '@lucide/svelte/icons/flower-2';
    import HideSidebarIcon from '@lucide/svelte/icons/panel-left-close';
    import SquareIcon from '@lucide/svelte/icons/square';
    import { onDestroy } from 'svelte';
    import { version } from '$app/environment';
    import ExportDialog from './ExportDialog.svelte';
    import ImageDropzone from './ImageDropzone.svelte';
    import OptionsDialog from './OptionsDialog.svelte';
    import ResolutionSettings from './ResolutionSettings.svelte';
    import ThemeToggle from './ThemeToggle.svelte';
    import ProjectActions from '$lib/components/project/ProjectActions.svelte';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { Slider } from '$lib/components/ui/slider';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { LoadedImage } from '$lib/image/loadImage';
    import type { Pattern } from '$lib/pattern/pattern';
    import type { ProjectFile } from '$lib/project/file/projectFile.svelte';
    import type { PatternSettings, SettingsChange } from '$lib/project/patternSettings';
    import { SettingsDraft } from '$lib/project/settingsDraft.svelte';

    // Limits of the slider of the colors.
    const MIN_COLORS = 2;
    const MAX_COLORS = 60;

    /**
     * @property file The file of the project.
     * @property isVisible False to hide the sidebar.
     * @property onHide Called when the user wants to hide the sidebar.
     * @property onImport Called with each imported image, and the name of its file.
     * @property onNew Called when the user wants to start a blank project.
     * @property onOpen Called when the user wants to open another project.
     * @property onSettingsChange Called with the settings that are changed.
     * @property pattern The current pattern, or undefined if it cannot be created.
     * @property settings The settings of the pattern.
     */
    type Props = {
        file: ProjectFile;
        isVisible: boolean;
        onHide: () => void;
        onImport: (image: LoadedImage, fileName: string) => void;
        onNew: () => void;
        onOpen: () => void;
        onSettingsChange: (change: SettingsChange) => void;
        pattern: Pattern | undefined;
        settings: PatternSettings;
    };

    const { file, isVisible, onHide, onImport, onNew, onOpen, onSettingsChange, pattern, settings }: Props = $props();

    const draft = new SettingsDraft(
        () => settings,
        change => {
            onSettingsChange(change);
        },
    );
    const { fileName, maxColors, shape } = $derived(draft.settings);

    onDestroy(() => {
        draft.cancel();
    });

    /**
     * Changes the maximum number of colors of the pattern.
     * @param newMaxColors The maximum number of colors.
     */
    function handleMaxColorsChange(newMaxColors: number): void {
        draft.applyLater({ maxColors: newMaxColors });
    }
</script>

<!-- Its content keeps the same width while the column shrinks. It is never removed, so that an image being loaded is not lost. -->
<aside
    class={[
        'flex min-h-0 justify-end overflow-hidden transition-[visibility] duration-200 motion-reduce:transition-none',
        { invisible: !isVisible },
    ]}
    inert={!isVisible}
>
    <div class="flex w-80 shrink-0 flex-col border-r bg-card text-card-foreground">
        <header class="flex h-16 shrink-0 items-center gap-2.5 border-b px-5">
            <FlowerIcon class="size-6 text-ring" />
            <h1 class="flex-1 text-lg font-semibold tracking-tight">{m.app_name()}</h1>
            <div class="flex gap-1">
                <ThemeToggle />
                <IconButton label={m.sidebar_hide()} onClick={onHide}>
                    <HideSidebarIcon class="size-5" />
                </IconButton>
            </div>
        </header>

        <div class="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-5">
            <ProjectActions {file} {onNew} {onOpen} />

            <!-- Import -->
            <section class="flex flex-col gap-3">
                <h2 class="text-sm font-medium">{m.import_title()}</h2>
                <ImageDropzone
                    {fileName}
                    onLoad={(newImage, newFileName) => {
                        // The settings that are still waiting are for the new image.
                        draft.apply({});
                        onImport(newImage, newFileName);
                    }}
                />
            </section>

            <ResolutionSettings {draft} />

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
                        draft.apply({ shape: newShape });
                    }}
                />
            </section>

            <ExportDialog {fileName} {pattern} />
        </div>

        <footer
            class="flex shrink-0 items-center justify-between border-t py-1 pr-3 pl-5 text-xs text-muted-foreground"
        >
            {m.version({ version })}
            <OptionsDialog />
        </footer>
    </div>
</aside>
