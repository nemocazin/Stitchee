import { mirrorStitches, NO_MIRROR, type Mirror } from './mirrorStitches';
import type { CellChange, CellContent, PatternEdit } from './patternEdit';
import { listPastedCells, type ClipPlacement, type StitchClip } from './stitchClip';
import { EMPTY_CELL, getStitchCode, isInsideShape, type Pattern, type PatternColor, type Stitch } from '../pattern';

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
function createCellEdit(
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
 * Creates an edit that changes the stitch of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @param stitch The new stitch.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createStitchEdit(pattern: Pattern, cells: number[], stitch: Stitch): PatternEdit | undefined {
    const stitchCode = getStitchCode(stitch);
    return createCellEdit(pattern, cells, pattern.palette, ({ colorIndex }) => ({ colorIndex, stitchCode }));
}

/**
 * Finds a color in a palette.
 * @details If it is not there yet, it is added at the end, so that the other colors keep their position.
 * @param palette The palette to search, which is not modified.
 * @param hex The color to find, as #RRGGBB.
 * @returns The palette that contains the color, and the position of the color.
 */
function findOrAddColor(palette: PatternColor[], hex: string): { colorIndex: number; palette: PatternColor[] } {
    const colorIndex = palette.findIndex(color => color.hex === hex);
    if (colorIndex === -1) {
        return { colorIndex: palette.length, palette: [...palette, { count: 0, hex }] };
    }
    return { colorIndex, palette };
}

/**
 * Creates an edit that changes the color of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createCellColorEdit(pattern: Pattern, cells: number[], hex: string): PatternEdit | undefined {
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    return createCellEdit(pattern, cells, palette, ({ stitchCode }) => ({ colorIndex, stitchCode }));
}

/**
 * Checks if a cell is inside of the fabric.
 * @param pattern The pattern that contains the cell.
 * @param cell The position of the cell.
 * @returns False if it is in a corner around the circle.
 */
function isCellInside({ columns, shape }: Pattern, cell: number): boolean {
    return isInsideShape(shape, cell % columns, Math.floor(cell / columns), columns);
}

/**
 * Creates an edit that draws the same stitch in some cells, whether they are empty or not.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells. The ones outside of the fabric are ignored.
 * @param stitch The stitch to draw.
 * @param hex The color of the stitch, as #RRGGBB.
 * @param mirror The directions in which the stitches are also reflected. By default, they are not.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createDrawEdit(
    pattern: Pattern,
    cells: number[],
    stitch: Stitch,
    hex: string,
    mirror: Mirror = NO_MIRROR,
): PatternEdit | undefined {
    const stitches = mirrorStitches(pattern, cells, stitch, mirror);
    const cellsInside = [...stitches.keys()].filter(cell => isCellInside(pattern, cell));
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    return createCellEdit(pattern, cellsInside, palette, (_oldContent, cell) => ({
        colorIndex,
        stitchCode: getStitchCode(stitches.get(cell) ?? stitch),
    }));
}

/**
 * Creates an edit that draws the same stitch in all the cells of a color, wherever they are.
 * @param pattern The pattern to edit.
 * @param cell The position of a cell of this color. If it is empty, all the empty cells are filled.
 * @param stitch The stitch to draw.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createColorFillEdit(
    pattern: Pattern,
    cell: number,
    stitch: Stitch,
    hex: string,
): PatternEdit | undefined {
    const { colorIndexes, stitchCodes } = pattern;
    const isEmpty = stitchCodes[cell] === EMPTY_CELL;
    const oldHex = pattern.palette[colorIndexes[cell] ?? 0]?.hex;

    // Several positions of the palette can have the same color.
    const isSameColor = pattern.palette.map(color => color.hex === oldHex);

    const cells: number[] = [];
    stitchCodes.forEach((otherCode, position) => {
        const isOtherEmpty = otherCode === EMPTY_CELL;
        if (isOtherEmpty === isEmpty && (isEmpty || isSameColor[colorIndexes[position] ?? 0] === true)) {
            cells.push(position);
        }
    });

    // The corners around a circle are empty, but they cannot be filled.
    const cellsInside = cells.filter(position => isCellInside(pattern, position));
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    const stitchCode = getStitchCode(stitch);
    return createCellEdit(pattern, cellsInside, palette, () => ({ colorIndex, stitchCode }));
}

/**
 * Creates an edit that draws the same stitch in all the cells, whether they are empty or not.
 * @param pattern The pattern to edit.
 * @param stitch The stitch to draw.
 * @param hex The color of the stitch, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createFillEdit(pattern: Pattern, stitch: Stitch, hex: string): PatternEdit | undefined {
    const { columns, rows, shape } = pattern;
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    const stitchCode = getStitchCode(stitch);

    // Only the cells inside of the fabric are filled. The others are already empty.
    const colorIndexes = pattern.colorIndexes.slice();
    const stitchCodes = pattern.stitchCodes.slice();
    let count = 0;
    let isChanged = false;
    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            if (isInsideShape(shape, column, row, columns)) {
                const cell = row * columns + column;
                isChanged ||= colorIndexes[cell] !== colorIndex || stitchCodes[cell] !== stitchCode;
                colorIndexes[cell] = colorIndex;
                stitchCodes[cell] = stitchCode;
                count += 1;
            }
        }
    }
    if (!isChanged) {
        return undefined;
    }

    // The other colors keep their position, without any stitch.
    const newPalette = palette.map(color => ({ ...color, count: 0 })).with(colorIndex, { count, hex });
    return { newPattern: { ...pattern, colorIndexes, palette: newPalette, stitchCodes }, oldPattern: pattern };
}

/**
 * Creates an edit that pastes copied stitches. The cells that are empty in the copy do not change.
 * @param pattern The pattern to edit.
 * @param clip The copied stitches.
 * @param placement Where to paste the stitches.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createPasteEdit(pattern: Pattern, clip: StitchClip, placement: ClipPlacement): PatternEdit | undefined {
    const { columns } = pattern;
    const cells = listPastedCells(pattern, clip, placement);

    /**
     * Finds the copied stitch to paste in a cell.
     * @param cell The position of the cell in the pattern.
     * @returns The position of the stitch in the copy.
     */
    function getClipPosition(cell: number): number {
        return (Math.floor(cell / columns) - placement.top) * clip.columns + (cell % columns) - placement.left;
    }

    // The colors have other positions in the palette of the pattern. Only the ones that are pasted are added.
    let { palette } = pattern;
    const newColorIndexes = new Map<number, number>();
    for (const clipIndex of new Set(cells.map(cell => clip.colorIndexes[getClipPosition(cell)] ?? 0))) {
        const color = findOrAddColor(palette, clip.palette[clipIndex]?.hex ?? '#000000');
        newColorIndexes.set(clipIndex, color.colorIndex);
        palette = color.palette;
    }

    return createCellEdit(pattern, cells, palette, (_oldContent, cell) => {
        const position = getClipPosition(cell);
        return {
            colorIndex: newColorIndexes.get(clip.colorIndexes[position] ?? 0) ?? 0,
            stitchCode: clip.stitchCodes[position] ?? EMPTY_CELL,
        };
    });
}

/**
 * Creates an edit that removes the stitches of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @returns The edit, or undefined if the cells are already empty.
 */
export function createEraseEdit(pattern: Pattern, cells: number[]): PatternEdit | undefined {
    return createCellEdit(pattern, cells, pattern.palette, ({ colorIndex }) => ({
        colorIndex,
        stitchCode: EMPTY_CELL,
    }));
}

/**
 * Creates an edit that changes a color of the palette, and so all the cells that use it.
 * @details Colors keep their position in the palette, even if two of them become the same.
 * They are then a single color for the user, so all the positions that have this color are changed together.
 * @param pattern The pattern to edit.
 * @param index The position of the color in the palette.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createPaletteEdit(pattern: Pattern, index: number, hex: string): PatternEdit | undefined {
    const oldHex = pattern.palette[index]?.hex;
    if (oldHex === undefined || oldHex === hex) {
        return undefined;
    }

    const newPalette = pattern.palette.map(color => {
        if (color.hex === oldHex) {
            return { ...color, hex };
        }
        return color;
    });
    return { cells: [], newPalette, oldPalette: pattern.palette };
}
