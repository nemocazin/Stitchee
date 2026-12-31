import type { Editor } from './editor.svelte';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Something to do when a shortcut is pressed. */
type Command = (editor: Editor, project: PatternProject) => void;

/**
 * Cancels the last undo.
 * @param _editor The editor, which is not used.
 * @param project The project to edit.
 */
function redo(_editor: Editor, project: PatternProject): void {
    project.history.redo();
}

/** What the keys do with Ctrl, or Cmd on macOS. */
const COMMANDS: Partial<Record<string, Command>> = {
    c: (_editor, project) => {
        project.clipboard.copy();
    },
    'shift+z': redo,
    v: editor => {
        editor.paste();
    },
    x: (_editor, project) => {
        project.cutSelection();
    },
    y: redo,
    z: (_editor, project) => {
        project.history.undo();
    },
};

/**
 * Checks if the user is typing in a text field, which has its own shortcuts.
 * @param target The element that has the focus.
 * @returns True for a text or number field.
 */
function isTextField(target: EventTarget | null): boolean {
    return target instanceof HTMLInputElement && target.type !== 'range';
}

/**
 * Checks if a dialog or an alert covers the pattern.
 * @details The popovers are not modal, so the shortcuts still work with them.
 * @returns True if one is open.
 */
function isModalOpen(): boolean {
    return document.querySelector('[aria-modal="true"]') !== null;
}

/**
 * Finds what a key does with Ctrl.
 * @param event The event of the pressed key.
 * @returns The command, or undefined if there is none.
 */
function findCommand(event: KeyboardEvent): Command | undefined {
    if (!event.ctrlKey && !event.metaKey) {
        return undefined;
    }

    let key = event.key.toLowerCase();
    if (event.shiftKey) {
        key = `shift+${key}`;
    }
    return COMMANDS[key];
}

/**
 * Runs the keyboard shortcut of a pressed key, if any: a command with Ctrl, delete or clear.
 * @param event The event of the pressed key.
 * @param editor The editor that shows the pattern.
 * @param project The project to edit.
 */
export function runShortcut(event: KeyboardEvent, editor: Editor, project: PatternProject): void {
    if (isModalOpen()) {
        return;
    }
    if (event.key === 'Escape') {
        editor.clear();
    }
    if (isTextField(event.target)) {
        return;
    }

    const command = findCommand(event);
    if (command) {
        event.preventDefault();
        command(editor, project);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        project.eraseSelection();
    }
}
