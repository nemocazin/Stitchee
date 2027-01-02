import { getCommandKey } from './getCommandKey';
import { isModalOpen } from './isModalOpen';
import type { Editor } from '$lib/editor/editor.svelte';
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
type Commands = Partial<Record<string, Command>>;

const HISTORY_COMMANDS: Commands = {
    'shift+z': redo,
    y: redo,
    z: (_editor, project) => {
        project.history.undo();
    },
};

/** The commands that need to see the selection. */
const SELECTION_COMMANDS: Commands = {
    c: (_editor, project) => {
        project.clipboard.copy();
    },
    v: editor => {
        editor.paste();
    },
    x: (_editor, project) => {
        project.cutSelection();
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
 * Checks if the focus is in an open menu or list, where the letters go to the item that starts with them.
 * @param target The element that has the focus.
 * @returns True for a menu or a list.
 */
function isMenu(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('[role="menu"], [role="listbox"]') !== null;
}

/**
 * Checks if a key is pressed alone.
 * @param event The event of the pressed key.
 * @returns False with Ctrl, Alt, Shift or Cmd.
 */
function isPlainKey({ altKey, ctrlKey, metaKey, shiftKey }: KeyboardEvent): boolean {
    return !altKey && !ctrlKey && !metaKey && !shiftKey;
}

/**
 * Finds what a key does with Ctrl.
 * @param event The event of the pressed key.
 * @param isFlat False if the pattern is shown in 3D, where nothing can be selected.
 * @returns The command, or undefined if there is none.
 */
function findCommand(event: KeyboardEvent, isFlat: boolean): Command | undefined {
    const key = getCommandKey(event) ?? '';
    if (isFlat && SELECTION_COMMANDS[key]) {
        return SELECTION_COMMANDS[key];
    }
    return HISTORY_COMMANDS[key];
}

/**
 * Runs the keyboard shortcut of a pressed key, if any: a command with Ctrl, a tool, delete or clear.
 * @param event The event of the pressed key.
 * @param editor The editor that shows the pattern.
 * @param project The project to edit.
 * @param isFlat False if the pattern is shown in 3D, where nothing can be selected.
 */
export function runEditorShortcut(event: KeyboardEvent, editor: Editor, project: PatternProject, isFlat = true): void {
    if (isModalOpen()) {
        return;
    }
    if (isFlat && event.key === 'Escape') {
        editor.clear();
    }
    if (isTextField(event.target)) {
        return;
    }

    const command = findCommand(event, isFlat);
    if (command) {
        event.preventDefault();
        command(editor, project);
    } else if (isFlat && (event.key === 'Delete' || event.key === 'Backspace')) {
        project.eraseSelection();
    } else if (isFlat && isPlainKey(event) && !isMenu(event.target)) {
        editor.selectToolByKey(event.key.toLowerCase());
    }
}
