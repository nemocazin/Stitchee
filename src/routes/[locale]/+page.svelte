<script lang="ts">
    import DiscardDialog from '$lib/components/editor/DiscardDialog.svelte';
    import EditorWorkspace from '$lib/components/editor/EditorWorkspace.svelte';
    import AppSidebar from '$lib/components/sidebar/AppSidebar.svelte';
    import type { DisplayMode } from '$lib/pattern/pattern';
    import { PatternProject } from '$lib/project/patternProject.svelte';

    const project = new PatternProject();

    // Kept here so that it does not change with the image.
    let displayMode = $state<DisplayMode>('stitches');

    let isSidebarVisible = $state(true);

    // The button of the toolbar is only needed when the sidebar is hidden.
    const onSidebarShow = $derived.by(() => {
        if (isSidebarVisible) {
            return undefined;
        }
        return showSidebar;
    });

    /** Shows the sidebar. */
    function showSidebar(): void {
        isSidebarVisible = true;
    }

    /** Hides the sidebar, to leave more space for the pattern. */
    function hideSidebar(): void {
        isSidebarVisible = false;
    }

    /**
     * Changes how the pattern is displayed.
     * @param newDisplayMode The display mode.
     */
    function handleDisplayModeChange(newDisplayMode: DisplayMode): void {
        displayMode = newDisplayMode;
    }
</script>

<div
    class={[
        'grid h-screen grid-rows-[minmax(0,1fr)] transition-[grid-template-columns] duration-200 motion-reduce:transition-none',
        {
            'grid-cols-[20rem_minmax(0,1fr)_20rem]': isSidebarVisible,
            'grid-cols-[0rem_minmax(0,1fr)_20rem]': !isSidebarVisible,
        },
    ]}
>
    <AppSidebar
        isVisible={isSidebarVisible}
        pattern={project.pattern}
        settings={project.settings}
        onHide={hideSidebar}
        onSettingsChange={change => {
            project.changeSettings(change);
        }}
    />
    <!-- A new image starts with a new editor. -->
    {#key project.settings.image}
        <EditorWorkspace {displayMode} {project} onDisplayModeChange={handleDisplayModeChange} {onSidebarShow} />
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
