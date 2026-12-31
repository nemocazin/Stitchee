import { createCellEdit, findOrAddColor } from './createCellEdit';
import type { PatternEdit } from './patternEdit';
import { listPastedCells, type ClipPlacement, type StitchClip } from './stitchClip';
import { getCell, getCellPosition } from '../cellPosition';
import { EMPTY_CELL, type Pattern } from '../pattern';

/**
 * Creates an edit that pastes copied stitches. The cells that are empty in the copy do not change.
 * @param pattern The pattern to edit.
 * @param clip The copied stitches.
 * @param placement Where to paste the stitches.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createPasteEdit(pattern: Pattern, clip: StitchClip, placement: ClipPlacement): PatternEdit | undefined {
    const cells = listPastedCells(pattern, clip, placement);

    /**
     * Finds the copied stitch to paste in a cell.
     * @param cell The position of the cell in the pattern.
     * @returns The position of the stitch in the copy.
     */
    function getClipPosition(cell: number): number {
        const { column, row } = getCellPosition(cell, pattern.columns);
        return getCell({ column: column - placement.left, row: row - placement.top }, clip.columns);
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
