<script lang="ts">
    import { onMount } from 'svelte';
    import DiscardDialog from '$lib/components/editor/DiscardDialog.svelte';
    import EditorWorkspace from '$lib/components/editor/EditorWorkspace.svelte';
    import FileFailureDialog from '$lib/components/project/FileFailureDialog.svelte';
    import UnsavedDialog from '$lib/components/project/UnsavedDialog.svelte';
    import AppSidebar from '$lib/components/sidebar/AppSidebar.svelte';
    import * as Tooltip from '$lib/components/ui/tooltip';
    import { DisplayOptions } from '$lib/editor/displayOptions.svelte';
    import type { LoadedImage } from '$lib/image/loadImage';
    import { ProjectFile } from '$lib/project/file/projectFile.svelte';
    import { UnsavedGuard } from '$lib/project/file/unsavedGuard.svelte';
    import { PatternProject } from '$lib/project/patternProject.svelte';
    import { runFileShortcut } from '$lib/shortcuts/fileShortcuts';

    const project = new PatternProject();
    const file = new ProjectFile(project);
    const guard = new UnsavedGuard(file);
    const display = new DisplayOptions();

    onMount(() => guard.watchWindow());

    /** Starts a blank project, once the user agrees to lose the current one. */
    async function createProject(): Promise<void> {
        await guard.run(() => {
            file.createNew();
        });
    }

    /** Opens another project, once the user agrees to lose the current one. */
    async function openProject(): Promise<void> {
        await guard.run(async () => {
            await file.open();
        });
    }

    /**
     * Starts a pattern from an image. The user must agree first if it would lose some work.
     * @param image The imported image.
     * @param fileName The name of its file.
     */
    async function importImage(image: LoadedImage, fileName: string): Promise<void> {
        if (!project.hasEdits()) {
            project.startFromImage(image, fileName);
            return;
        }
        await guard.run(
            () => {
                project.startFromImage(image, fileName);
            },
            () => {
                // Free the memory of the image, since it will not be used.
                image.bitmap.close();
            },
        );
    }
</script>

<svelte:window
    onbeforeunload={event => {
        guard.handleUnload(event);
    }}
    onkeydown={async event => {
        await runFileShortcut(event, {
            createNew: createProject,
            open: openProject,
            save: async () => await file.save(),
            saveAs: async () => await file.saveAs(),
        });
    }}
/>

<!-- The hints share a delay: once one is shown, the next ones are shown at once. -->
<Tooltip.Provider delayDuration={500} ignoreNonKeyboardFocus>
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
            {file}
            isVisible={display.isSidebarVisible}
            pattern={project.pattern}
            settings={project.settings}
            onHide={() => {
                display.isSidebarVisible = false;
            }}
            onImport={importImage}
            onNew={createProject}
            onOpen={openProject}
            onSettingsChange={change => {
                project.changeSettings(change);
            }}
        />
        <!-- A new image and another project start with a new editor. -->
        {#key project.startId}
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

    <UnsavedDialog {guard} />
    <FileFailureDialog {file} />
</Tooltip.Provider>
