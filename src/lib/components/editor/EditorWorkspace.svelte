<script lang="ts">
    import { untrack } from 'svelte';
    import PatternEditor from './PatternEditor.svelte';
    import ColorPanel from '$lib/components/colors/ColorPanel.svelte';
    import type { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import { Editor } from '$lib/editor/editor.svelte';
    import type { PatternProject } from '$lib/project/patternProject.svelte';

    /**
     * @property display How the app is displayed.
     * @property project The project to edit. It must stay the same.
     */
    type Props = {
        display: DisplayOptions;
        project: PatternProject;
    };

    const { display, project }: Props = $props();

    const editor = new Editor(untrack(() => project));
</script>

<PatternEditor {display} {editor} {project} />
<ColorPanel
    activeColor={editor.activeColor}
    pattern={project.pattern}
    onColorChange={(index, hex, group) => {
        project.changePaletteColor(index, hex, group);
    }}
/>
