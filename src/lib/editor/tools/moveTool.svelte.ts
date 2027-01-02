import HandIcon from '@lucide/svelte/icons/hand';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';

/** Moves the pattern in the view. */
export class MoveTool implements EditorTool {
    readonly hasPencilOptions = false;
    readonly icon = HandIcon;
    readonly key = 'h';
    readonly label = m.tool_move;
    readonly name = 'move';
    readonly usesPencilColor = false;

    #isMoving = $state(false);
    readonly #view: EditorView;

    /**
     * Creates the tool.
     * @param view The view to move.
     */
    constructor(view: EditorView) {
        this.#view = view;
    }

    get cursor(): 'grab' | 'grabbing' {
        if (this.#isMoving) {
            return 'grabbing';
        }
        return 'grab';
    }

    /** Takes the pattern. */
    onPress(): void {
        this.#isMoving = true;
    }

    /**
     * Moves the pattern along with the pointer.
     * @param pointer The state of the pointer.
     */
    onMove({ movement }: ToolPointer): void {
        this.#view.pan(movement.x, movement.y);
    }

    /** Leaves the pattern where it is. */
    onRelease(): void {
        this.#isMoving = false;
    }

    /** Leaves the pattern where it is. */
    onCancel(): void {
        this.#isMoving = false;
    }
}
