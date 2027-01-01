import { applyEdit, hasCellChanges, revertEdit, type PatternEdit } from '$lib/pattern/editing/patternEdit';
import type { Pattern } from '$lib/pattern/pattern';

/**
 * What to do when an edit is undone, so that something else follows the pattern.
 * @property onRedo Called after the edit is applied again.
 * @property onUndo Called after the edit is canceled.
 */
export type EditFollower = {
    onRedo: () => void;
    onUndo: () => void;
};

/**
 * An edit that can be undone.
 * @property edit The edit.
 * @property follower What follows the edit, if anything.
 * @property group Identifies the edits that are undone together, such as all the colors tried in a color picker.
 */
type HistoryEntry = {
    edit: PatternEdit;
    follower: EditFollower | undefined;
    group: symbol | undefined;
};

/**
 * The pattern being edited, and the edits that led to it.
 * @property canRedo True if an edit has been undone.
 * @property canUndo True if there is an edit to undo.
 * @property hasCellEdits True if the content of some cells has been changed.
 * @property pattern The pattern, with all its edits. It is a new object after each edit.
 * @property position Identifies the current state of the pattern. Undoing an edit gives the previous position back.
 */
export class EditHistory {
    #pattern = $state.raw<Pattern>();
    #doneEntries = $state.raw<HistoryEntry[]>([]);
    #undoneEntries = $state.raw<HistoryEntry[]>([]);
    #hadCellEdits = $state(false);

    // Position of the pattern before any edit. It is different each time a history starts.
    #startPosition = $state.raw<object>({});

    readonly canRedo = $derived(this.#undoneEntries.length > 0);
    readonly canUndo = $derived(this.#doneEntries.length > 0);
    readonly hasCellEdits = $derived(this.#hadCellEdits || this.#doneEntries.some(({ edit }) => hasCellChanges(edit)));
    readonly position: object = $derived(this.#doneEntries.at(-1) ?? this.#startPosition);

    get pattern(): Pattern | undefined {
        return this.#pattern;
    }

    /**
     * Starts a new history.
     * @param pattern The pattern to edit, or undefined if there is none.
     * @param hadCellEdits True if some cells were already changed before, in a saved project.
     */
    reset(pattern: Pattern | undefined, hadCellEdits = false): void {
        this.#hadCellEdits = hadCellEdits;
        this.#startPosition = {};
        this.#pattern = pattern;
        this.#doneEntries = [];
        this.#undoneEntries = [];
    }

    /**
     * Edits the pattern.
     * @param createEdit Creates the edit from the current pattern, or returns undefined if there is nothing to change.
     * @param group Identifies the edits to undo together. An edit replaces the previous one if they have the same group.
     * @param follower What to do when the edit is undone, or applied again.
     */
    edit(createEdit: (pattern: Pattern) => PatternEdit | undefined, group?: symbol, follower?: EditFollower): void {
        if (!this.#pattern) {
            return;
        }

        let pattern = this.#pattern;
        let entries = this.#doneEntries;
        const lastEntry = entries.at(-1);
        if (lastEntry && group !== undefined && lastEntry.group === group) {
            pattern = revertEdit(pattern, lastEntry.edit);
            entries = entries.slice(0, -1);
        }

        const edit = createEdit(pattern);
        if (edit) {
            pattern = applyEdit(pattern, edit);
            entries = [...entries, { edit, follower, group }];
        }

        // Edits that have been undone cannot be applied to a different pattern.
        if (pattern !== this.#pattern) {
            this.#pattern = pattern;
            this.#doneEntries = entries;
            this.#undoneEntries = [];
        }
    }

    /** Cancels the last edit. */
    undo(): void {
        const entry = this.#doneEntries.at(-1);
        if (this.#pattern && entry) {
            this.#pattern = revertEdit(this.#pattern, entry.edit);
            this.#doneEntries = this.#doneEntries.slice(0, -1);
            this.#undoneEntries = [...this.#undoneEntries, entry];
            entry.follower?.onUndo();
        }
    }

    /** Applies the last canceled edit again. */
    redo(): void {
        const entry = this.#undoneEntries.at(-1);
        if (this.#pattern && entry) {
            this.#pattern = applyEdit(this.#pattern, entry.edit);
            this.#undoneEntries = this.#undoneEntries.slice(0, -1);
            this.#doneEntries = [...this.#doneEntries, entry];
            entry.follower?.onRedo();
        }
    }
}
