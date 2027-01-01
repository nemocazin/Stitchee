<script lang="ts">
    import * as AlertDialog from '$lib/components/ui/alert-dialog';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { ProjectFile, ProjectFileError, ProjectFileFailure } from '$lib/project/file/projectFile.svelte';

    /**
     * @property file The file of the project.
     */
    type Props = {
        file: ProjectFile;
    };

    const { file }: Props = $props();

    // Messages of the alert.
    const titles: Record<ProjectFileError, () => string> = {
        damaged: m.project_error_open_title,
        tooRecent: m.project_error_open_title,
        unreadable: m.project_error_open_title,
        unwritable: m.project_error_save_title,
    };
    const descriptions: Record<ProjectFileError, (inputs: { name: string }) => string> = {
        damaged: m.project_error_damaged,
        tooRecent: m.project_error_too_recent,
        unreadable: m.project_error_unreadable,
        unwritable: m.project_error_unwritable,
    };

    // Kept when the alert closes, so that its text stays during the animation.
    let lastFailure = $state.raw<ProjectFileFailure>({ name: '', reason: 'damaged' });
    $effect.pre(() => {
        lastFailure = file.failure ?? lastFailure;
    });

    /**
     * Forgets the failure once the alert is closed.
     * @param isStillOpen True if the alert stays open.
     */
    function handleOpenChange(isStillOpen: boolean): void {
        if (!isStillOpen) {
            file.dismissFailure();
        }
    }
</script>

<AlertDialog.Root bind:open={() => file.failure !== undefined, handleOpenChange}>
    <AlertDialog.Content>
        <AlertDialog.Header>
            <AlertDialog.Title>{titles[lastFailure.reason]()}</AlertDialog.Title>
            <AlertDialog.Description class="wrap-anywhere">
                {descriptions[lastFailure.reason]({ name: lastFailure.name })}
            </AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
            <AlertDialog.Action
                onclick={() => {
                    file.dismissFailure();
                }}
            >
                {m.error_close()}
            </AlertDialog.Action>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
