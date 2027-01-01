<script lang="ts">
    import NewIcon from '@lucide/svelte/icons/file-plus';
    import OpenIcon from '@lucide/svelte/icons/folder-open';
    import SaveIcon from '@lucide/svelte/icons/save';
    import SaveAsIcon from '@lucide/svelte/icons/save-all';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { Button } from '$lib/components/ui/button';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { ProjectFile } from '$lib/project/file/projectFile.svelte';

    /**
     * @property file The file of the project.
     * @property onNew Called when the user wants to start a blank project.
     * @property onOpen Called when the user wants to open another project.
     */
    type Props = {
        file: ProjectFile;
        onNew: () => void;
        onOpen: () => void;
    };

    const { file, onNew, onOpen }: Props = $props();
</script>

<section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between gap-4">
        <h2 class="text-sm font-medium">{m.project()}</h2>
        <span class="min-w-0 truncate text-sm text-muted-foreground" title={file.name}>
            {#if file.hasUnsavedChanges}
                {m.project_unsaved()}
            {:else}
                {file.name}
            {/if}
        </span>
    </div>
    <div class="flex gap-2">
        <Button
            variant="outline"
            size="lg"
            class="flex-1"
            disabled={file.isBusy}
            title={m.project_new_hint()}
            onclick={onNew}
        >
            <NewIcon />
            {m.project_new()}
        </Button>
        <Button
            variant="outline"
            size="lg"
            class="flex-1"
            disabled={file.isBusy}
            title={m.project_open_hint()}
            onclick={onOpen}
        >
            <OpenIcon />
            {m.project_open()}
        </Button>
    </div>
    <div class="flex gap-2">
        <Button
            variant="outline"
            size="lg"
            class="flex-1"
            disabled={!file.canSave}
            title={m.project_save_hint()}
            onclick={async () => {
                await file.save();
            }}
        >
            <SaveIcon />
            {m.project_save()}
        </Button>
        <IconButton
            isDisabled={!file.canSave}
            label={m.project_save_as()}
            onClick={async () => {
                await file.saveAs();
            }}
        >
            <SaveAsIcon />
        </IconButton>
    </div>
</section>
