<script lang="ts">
    import { untrack } from 'svelte';
    import PatternEditor from './PatternEditor.svelte';
    import ColorPanel from '$lib/components/colors/ColorPanel.svelte';
    import { Editor } from '$lib/editor/editor.svelte';
    import type { DisplayMode } from '$lib/pattern/pattern';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /**
     * @property displayMode How the pattern is displayed.
     * @property onDisplayModeChange Called when the display mode is changed.
     * @property project The project to edit. It must stay the same.
     */
    type Props = {
        displayMode: DisplayMode;
        onDisplayModeChange: (displayMode: DisplayMode) => void;
        project: PatternProject;
    };

    const { displayMode, onDisplayModeChange, project }: Props = $props();

    const editor = new Editor(untrack(() => project));
</script>

<PatternEditor {displayMode} {editor} {project} {onDisplayModeChange} />
<ColorPanel
    activeColor={editor.activeColor}
    pattern={project.pattern}
    onColorChange={(index, hex, group) => {
        project.changePaletteColor(index, hex, group);
    }}
/>
