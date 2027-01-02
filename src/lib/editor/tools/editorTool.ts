import type { Component } from 'svelte';
import type { Point } from '../editorTypes';
import type { CellBounds } from '$lib/pattern/cellBounds';
import type { CellPosition } from '$lib/pattern/cellPosition';
import type { Mirror } from '$lib/pattern/editing/mirrorStitches';

/** Identifies a tool. */
export type ToolName = 'draw' | 'erase' | 'fill' | 'move' | 'pick' | 'ruler' | 'select';

/**
 * The state of the pointer when a tool is used.
 * @property isCommandPressed True if Ctrl is pressed, or Command on macOS.
 * @property isShiftPressed True if Shift is pressed.
 * @property movement The distance from the previous position.
 * @property point The position, from the top left corner of the view.
 */
export type ToolPointer = {
    isCommandPressed: boolean;
    isShiftPressed: boolean;
    movement: Point;
    point: Point;
};

/**
 * The distance between two cells.
 * @property corner The corner of the path that joins them, which is in the row of a cell and in the column of the other one.
 * @property end The second cell.
 * @property start The first cell.
 */
export type Measure = {
    corner: CellPosition;
    end: CellPosition;
    start: CellPosition;
};

/**
 * A tool of the editor: how it is shown, and what it does with the pointer.
 * @details To add a tool, create a class of this type, then add it to the list of the `Editor`.
 * @property area The cells to highlight while the tool is used, if any.
 * @property cursor The CSS cursor to show over the pattern.
 * @property hasPencilOptions True to show the stitches and the color of the pencil in the toolbar.
 * @property icon The icon of its button.
 * @property key The key that selects the tool, in lower case. Most of them are the ones of the usual drawing apps.
 * @property label Gives the description of its button.
 * @property measure The distance to show over the pattern, if any.
 * @property mirror The directions in which the tool reflects what it does, or undefined if it cannot use a mirror.
 * @property name Identifies the tool.
 * @property onCancel Called when the pointer is interrupted by the system. Nothing more must be done.
 * @property onClear Called when Escape is pressed or another tool is selected, to remove what the tool shows.
 * @property onHover Called when the pointer moves while it is not pressed.
 * @property onMove Called when the pointer moves while it is pressed.
 * @property onPress Called when the pointer is pressed.
 * @property onRelease Called when the pointer is released.
 * @property usesPencilColor True to highlight the color of the pencil in the list of colors.
 */
export type EditorTool = {
    readonly area?: CellBounds | undefined;
    readonly cursor: 'crosshair' | 'default' | 'grab' | 'grabbing' | 'move';
    readonly hasPencilOptions: boolean;
    readonly icon: Component;
    readonly key: string;
    readonly label: () => string;
    readonly measure?: Measure | undefined;
    readonly mirror?: Mirror | undefined;
    readonly name: ToolName;
    readonly usesPencilColor: boolean;
    onCancel?: () => void;
    onClear?: () => void;
    onHover?: (pointer: ToolPointer) => void;
    onMove?: (pointer: ToolPointer) => void;
    onPress: (pointer: ToolPointer) => void;
    onRelease?: () => void;
};
