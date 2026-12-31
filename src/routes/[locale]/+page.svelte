<script lang="ts">
    import DiscardDialog from '$lib/components/editor/DiscardDialog.svelte';
    import EditorWorkspace from '$lib/components/editor/EditorWorkspace.svelte';
    import AppSidebar from '$lib/components/sidebar/AppSidebar.svelte';
    import { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import { PatternProject } from '$lib/project/patternProject.svelte';

    const project = new PatternProject();
    const display = new DisplayOptions();
</script>

<div
    class={[
        'grid h-screen grid-rows-[minmax(0,1fr)] transition-[grid-template-columns] duration-200 motion-reduce:transition-none',
        {
            'grid-cols-[20rem_minmax(0,1fr)_20rem]': display.isSidebarVisible,
            'grid-cols-[0rem_minmax(0,1fr)_20rem]': !display.isSidebarVisible,
        },
    ]}
>
    <AppSidebar
        isVisible={display.isSidebarVisible}
        pattern={project.pattern}
        settings={project.settings}
        onHide={() => {
            display.isSidebarVisible = false;
        }}
        onSettingsChange={change => {
            project.changeSettings(change);
        }}
    />
    <!-- A new image starts with a new editor. -->
    {#key project.settings.image}
        <EditorWorkspace {display} {project} />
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
