import type { CellChange, CellContent, PatternEdit } from './patternEdit';
import { EMPTY_CELL, type Pattern, type PatternColor } from '../pattern';

/** Above this number of cells, an edit keeps both patterns instead of describing each cell. */
const MAX_CELL_CHANGES = 50_000;

/**
 * Creates an edit that changes the content of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @param palette The palette to use, whose counts are not updated yet.
 * @param change Gives the new content of a cell from its old one and its position.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createCellEdit(
    pattern: Pattern,
    cells: number[],
    palette: PatternColor[],
    change: (oldContent: CellContent, cell: number) => CellContent,
): PatternEdit | undefined {
    const newPalette = palette.map(color => ({ ...color }));

    /**
     * Updates the number of stitches of a color.
     * @param content The content of a cell of this color.
     * @param difference The number of stitches to add.
     */
    function updateCount({ colorIndex, stitchCode }: CellContent, difference: number): void {
        const color = newPalette[colorIndex];
        if (color && stitchCode !== EMPTY_CELL) {
            color.count += difference;
        }
    }

    // Many changes are directly written in a copy of the pattern.
    let newPattern: Pattern | undefined;
    if (cells.length > MAX_CELL_CHANGES) {
        const { colorIndexes, stitchCodes } = pattern;
        newPattern = {
            ...pattern,
            colorIndexes: colorIndexes.slice(),
            palette: newPalette,
            stitchCodes: stitchCodes.slice(),
        };
    }

    const changes: CellChange[] = [];
    let isChanged = false;
    for (const cell of cells) {
        const oldContent = {
            colorIndex: pattern.colorIndexes[cell] ?? 0,
            stitchCode: pattern.stitchCodes[cell] ?? EMPTY_CELL,
        };
        const newContent = change(oldContent, cell);
        if (newContent.colorIndex !== oldContent.colorIndex || newContent.stitchCode !== oldContent.stitchCode) {
            updateCount(oldContent, -1);
            updateCount(newContent, 1);
            isChanged = true;
            if (newPattern) {
                newPattern.colorIndexes[cell] = newContent.colorIndex;
                newPattern.stitchCodes[cell] = newContent.stitchCode;
            } else {
                changes.push({ cell, newContent, oldContent });
            }
        }
    }

    if (!isChanged) {
        return undefined;
    }
    if (newPattern) {
        return { newPattern, oldPattern: pattern };
    }
    return { cells: changes, newPalette, oldPalette: pattern.palette };
}

/**
 * Finds a color in a palette.
 * @details If it is not there yet, it is added at the end, so that the other colors keep their position.
 * @param palette The palette to search, which is not modified.
 * @param hex The color to find, as #RRGGBB.
 * @returns The palette that contains the color, and the position of the color.
 */
export function findOrAddColor(palette: PatternColor[], hex: string): { colorIndex: number; palette: PatternColor[] } {
    const colorIndex = palette.findIndex(color => color.hex === hex);
    if (colorIndex === -1) {
        return { colorIndex: palette.length, palette: [...palette, { count: 0, hex }] };
    }
    return { colorIndex, palette };
}
