<script lang="ts">
    import DiscardDialog from '$lib/components/editor/DiscardDialog.svelte';
    import EditorWorkspace from '$lib/components/editor/EditorWorkspace.svelte';
    import AppSidebar from '$lib/components/sidebar/AppSidebar.svelte';
    import type { DisplayMode } from '$lib/pattern/pattern';
    import { PatternProject } from '$lib/project/patternProject.svelte';

    const project = new PatternProject();

    // Kept here so that it does not change with the image.
    let displayMode = $state<DisplayMode>('stitches');

    /**
     * Changes how the pattern is displayed.
     * @param newDisplayMode The display mode.
     */
    function handleDisplayModeChange(newDisplayMode: DisplayMode): void {
        displayMode = newDisplayMode;
    }
</script>

<div class="grid h-screen grid-cols-[20rem_minmax(0,1fr)_20rem] grid-rows-[minmax(0,1fr)]">
    <AppSidebar
        pattern={project.pattern}
        settings={project.settings}
        onSettingsChange={change => {
            project.changeSettings(change);
        }}
    />
    <!-- A new image starts with a new editor. -->
    {#key project.settings.image}
        <EditorWorkspace {displayMode} {project} onDisplayModeChange={handleDisplayModeChange} />
    {/key}
</div>

<DiscardDialog
    isOpen={project.pendingChange !== undefined}
    onCancel={() => {
        project.cancelChange();
    }}
    onConfirm={() => {
        project.confirmChange();
    }}
/>
