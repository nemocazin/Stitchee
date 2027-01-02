import type { Point } from './editorTypes';
import { EditorView } from './editorView.svelte';
import { DrawTool } from './tools/drawTool';
import type { EditorTool, ToolName, ToolPointer } from './tools/editorTool';
import { EraseTool } from './tools/eraseTool';
import { FillTool } from './tools/fillTool';
import { MoveTool } from './tools/moveTool.svelte';
import { PickTool } from './tools/pickTool';
import { RulerTool } from './tools/rulerTool.svelte';
import { SelectTool } from './tools/selectTool.svelte';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/**
 * The editor of a pattern: its view and its tools.
 * @property activeColor The color to highlight in the list of colors, or undefined if the tool does not use any.
 * @property currentTool The tool being used, which is not the selected one while the right button is pressed.
 * @property tool The selected tool.
 * @property tools All the tools, in the order of the toolbar.
 * @property view The zoom and the position of the pattern.
 */
export class Editor {
    readonly view: EditorView;
    readonly tools: readonly EditorTool[];

    readonly #moveTool: MoveTool;
    readonly #project: PatternProject;
    #toolName = $state<ToolName>('move');
    #pressedTool = $state.raw<EditorTool>();

    // Last position of the pointer, or undefined if it is not over the view.
    #pointerPosition: Point | undefined;

    readonly tool: EditorTool = $derived.by(
        () => this.tools.find(({ name }) => name === this.#toolName) ?? this.#moveTool,
    );
    readonly currentTool: EditorTool = $derived(this.#pressedTool ?? this.tool);
    readonly activeColor = $derived.by(() => this.#getActiveColor());

    /**
     * Creates an editor that shows the whole pattern.
     * @param project The project to edit.
     */
    constructor(project: PatternProject) {
        this.#project = project;
        this.view = new EditorView(() => project.pattern);
        this.#moveTool = new MoveTool(this.view);
        this.tools = [
            this.#moveTool,
            new SelectTool(project, this.view),
            new DrawTool(project, this.view),
            new FillTool(project, this.view),
            new EraseTool(project, this.view),
            new PickTool(project, this.view),
            new RulerTool(project, this.view),
        ];
    }

    /**
     * Selects a tool.
     * @param name The name of the tool.
     */
    selectTool(name: ToolName): void {
        this.clear();
        this.#toolName = name;
    }

    /**
     * Selects the tool of a key, unless a tool is being used.
     * @param key The pressed key, in lower case.
     */
    selectToolByKey(key: string): void {
        const tool = this.tools.find(({ key: toolKey }) => toolKey === key);

        // Selecting the same tool again would remove what it shows.
        if (tool && tool !== this.tool && !this.#pressedTool) {
            this.selectTool(tool.name);
        }
    }

    /** Removes what the selected tool shows, such as the selection. */
    clear(): void {
        this.tool.onClear?.();
    }

    /**
     * Starts to use the selected tool.
     * @param pointer The state of the pointer.
     * @param isRightButton True if the right button is pressed, which always moves the pattern.
     */
    press(pointer: ToolPointer, isRightButton: boolean): void {
        this.#pointerPosition = pointer.point;
        let { tool } = this;
        if (isRightButton) {
            tool = this.#moveTool;
        }
        this.#pressedTool = tool;
        tool.onPress(pointer);
    }

    /**
     * Tells the tool that the pointer has moved, whether it is pressed or not.
     * @param pointer The state of the pointer.
     */
    move(pointer: ToolPointer): void {
        this.#pointerPosition = pointer.point;
        if (this.#pressedTool) {
            this.#pressedTool.onMove?.(pointer);
        } else {
            this.tool.onHover?.(pointer);
        }
    }

    /** Forgets the position of the pointer when it leaves the view. */
    leave(): void {
        this.#pointerPosition = undefined;
    }

    /**
     * Pastes the copied stitches from the cell under the pointer, or from the middle of the fitted pattern if the pointer is not over it.
     * @details The select tool is then used, because the pasted stitches are selected.
     */
    paste(): void {
        if (this.#project.clipboard.isEmpty || this.#pressedTool) {
            return;
        }
        const { x, y } = this.#pointerPosition ?? this.view.center;
        this.selectTool('select');
        this.#project.clipboard.paste(this.view.getClosestCell(x, y));
    }

    /** Stops using the tool. */
    release(): void {
        this.#pressedTool?.onRelease?.();
        this.#pressedTool = undefined;
    }

    /** Stops using the tool when the pointer is interrupted by the system. */
    cancel(): void {
        this.#pressedTool?.onCancel?.();
        this.#pressedTool = undefined;
    }

    /**
     * Finds the color to highlight in the list of colors.
     * @returns The color as #RRGGBB, or undefined if the tool does not use any.
     */
    #getActiveColor(): string | undefined {
        if (this.tool.usesPencilColor) {
            return this.#project.pencil.color;
        }
        return undefined;
    }
}
