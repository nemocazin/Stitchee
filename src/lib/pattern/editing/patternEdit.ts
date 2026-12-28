import type { Pattern, PatternColor } from '../pattern';

/**
 * What a cell contains.
 * @property colorIndex The position of its color in the palette.
 * @property stitchCode The code of its stitch, or `EMPTY_CELL`.
 */
export type CellContent = {
    colorIndex: number;
    stitchCode: number;
};

/**
 * The change of a single cell.
 * @property cell The position of the cell, row by row.
 * @property newContent The content of the cell after the change.
 * @property oldContent The content of the cell before the change.
 */
export type CellChange = {
    cell: number;
    newContent: CellContent;
    oldContent: CellContent;
};

/**
 * A change of some cells or of the palette.
 * It only contains what is different, so that a long history does not use much memory.
 * @property cells The changed cells.
 * @property newPalette The palette after the change.
 * @property oldPalette The palette before the change.
 */
type PartialEdit = {
    cells: CellChange[];
    newPalette: PatternColor[];
    oldPalette: PatternColor[];
};

/**
 * A change of many cells. Both patterns are kept, which is much lighter than describing every cell.
 * @property newPattern The pattern after the change.
 * @property oldPattern The pattern before the change.
 */
type FullEdit = {
    newPattern: Pattern;
    oldPattern: Pattern;
};

/** A change of a pattern that can be undone. */
export type PatternEdit = FullEdit | PartialEdit;

/**
 * Checks if an edit changes the content of some cells, and not only the colors of the palette.
 * @param edit The edit to check.
 * @returns True if some cells are changed.
 */
export function hasCellChanges(edit: PatternEdit): boolean {
    return 'newPattern' in edit || edit.cells.length > 0;
}

/**
 * Writes the content of some cells.
 * @param pattern The original pattern, which is not modified.
 * @param palette The palette of the new pattern.
 * @param changes The changed cells.
 * @param getContent Gives the content to write from the change of a cell.
 * @returns The new pattern.
 */
function writeCells(
    pattern: Pattern,
    palette: PatternColor[],
    changes: CellChange[],
    getContent: (change: CellChange) => CellContent,
): Pattern {
    // Cells can be shared between both patterns if they are the same.
    if (changes.length === 0) {
        return { ...pattern, palette };
    }

    const colorIndexes = pattern.colorIndexes.slice();
    const stitchCodes = pattern.stitchCodes.slice();
    for (const change of changes) {
        const { colorIndex, stitchCode } = getContent(change);
        colorIndexes[change.cell] = colorIndex;
        stitchCodes[change.cell] = stitchCode;
    }
    return { ...pattern, colorIndexes, palette, stitchCodes };
}

/**
 * Applies an edit to a pattern.
 * @param pattern The pattern for which the edit was created. It is not modified.
 * @param edit The edit to apply.
 * @returns The new pattern.
 */
export function applyEdit(pattern: Pattern, edit: PatternEdit): Pattern {
    if ('newPattern' in edit) {
        return edit.newPattern;
    }
    return writeCells(pattern, edit.newPalette, edit.cells, ({ newContent }) => newContent);
}

/**
 * Cancels an edit.
 * @param pattern The pattern right after the edit. It is not modified.
 * @param edit The edit to cancel.
 * @returns The pattern as it was before the edit.
 */
export function revertEdit(pattern: Pattern, edit: PatternEdit): Pattern {
    if ('oldPattern' in edit) {
        return edit.oldPattern;
    }
    return writeCells(pattern, edit.oldPalette, edit.cells, ({ oldContent }) => oldContent);
}
