import { getCommandKey } from './getCommandKey';
import { isModalOpen } from './isModalOpen';
import type { ProjectFile } from '$lib/project/file/projectFile.svelte';
import type { UnsavedGuard } from '$lib/project/file/unsavedGuard.svelte';

/** Something to do when a shortcut is pressed. */
type Command = (file: ProjectFile, guard: UnsavedGuard) => Promise<unknown>;

const COMMANDS: Partial<Record<string, Command>> = {
    o: async (file, guard) => {
        await guard.run(async () => {
            await file.open();
        });
    },
    s: async file => await file.save(),
    'shift+s': async file => await file.saveAs(),
};

/**
 * Runs the keyboard shortcut that saves or opens a project, if it is the pressed one.
 * @details Unlike the shortcuts of the editor, they also work in a text field.
 * @param event The event of the pressed key.
 * @param file The file of the project.
 * @param guard Protects the changes that are not saved.
 */
export async function runFileShortcut(event: KeyboardEvent, file: ProjectFile, guard: UnsavedGuard): Promise<void> {
    const command = COMMANDS[getCommandKey(event) ?? ''];
    if (!command) {
        return;
    }

    // The browser has its own shortcuts to save and open a page.
    event.preventDefault();
    if (!event.repeat && !isModalOpen()) {
        await command(file, guard);
    }
}
