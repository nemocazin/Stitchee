import EraserIcon from '@lucide/svelte/icons/eraser';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool } from './editorTool';
import { StrokeTool } from './strokeTool';
import { m } from '$lib/generated/paraglide/messages.js';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Makes the cells empty. */
export class EraseTool extends StrokeTool implements EditorTool {
    readonly hasPencilOptions = false;
    readonly icon = EraserIcon;
    readonly key = 'e';
    readonly label = m.tool_erase;
    readonly name = 'erase';
    readonly usesPencilColor = false;

    readonly #project: PatternProject;

    /**
     * Creates the tool.
     * @param project The project to edit.
     * @param view The view of the pattern.
     */
    constructor(project: PatternProject, view: EditorView) {
        super(view);
        this.#project = project;
    }

    /**
     * Erases the cells of the stroke.
     * @param cells The positions of the cells.
     * @param group Identifies the stroke, so that it is undone at once.
     */
    protected changeCells(cells: number[], group: symbol): void {
        this.#project.erase(cells, group);
    }
}
