import { getCommandKey } from './getCommandKey';
import { isModalOpen } from './isModalOpen';

/**
 * What the shortcuts do with the file of the project.
 * @property createNew Starts a blank project.
 * @property open Opens another project.
 * @property save Saves the project.
 * @property saveAs Saves the project in another file.
 */
export type FileCommands = {
    createNew: () => Promise<unknown>;
    open: () => Promise<unknown>;
    save: () => Promise<unknown>;
    saveAs: () => Promise<unknown>;
};

/** The command of each key, with Ctrl, or Cmd on macOS. */
const COMMAND_NAMES: Partial<Record<string, keyof FileCommands>> = {
    n: 'createNew',
    o: 'open',
    s: 'save',
    'shift+s': 'saveAs',
};

/**
 * Runs the keyboard shortcut that creates, opens or saves a project, if it is the pressed one.
 * @details Unlike the shortcuts of the editor, they also work in a text field.
 * @param event The event of the pressed key.
 * @param commands What the shortcuts do.
 */
export async function runFileShortcut(event: KeyboardEvent, commands: FileCommands): Promise<void> {
    const name = COMMAND_NAMES[getCommandKey(event) ?? ''];
    if (!name) {
        return;
    }

    // The browser has its own shortcuts to save and open a page.
    event.preventDefault();
    if (!event.repeat && !isModalOpen()) {
        await commands[name]();
    }
}
