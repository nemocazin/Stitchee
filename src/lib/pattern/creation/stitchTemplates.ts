import type { Stitch } from '../pattern';

/**
 * A shape that a stitch can represent, in a cell divided into a grid of squares.
 * @property mask The squares covered by the shape, row by row: 1 if the square is covered, 0 otherwise.
 * @property size The number of covered squares.
 * @property stitch The stitch to make for this shape.
 */
export type StitchTemplate = {
    mask: Uint8Array;
    size: number;
    stitch: Stitch;
};

/**
 * Creates the template of a shape.
 * @param stitch The stitch to make for this shape.
 * @param detail The number of squares on each side of the cell.
 * @param isCovered Tells if a square is covered by the shape, from its position.
 * @returns The template.
 */
function createTemplate(stitch: Stitch, detail: number, isCovered: (x: number, y: number) => boolean): StitchTemplate {
    const mask = Uint8Array.from({ length: detail ** 2 }, (_, index) =>
        Number(isCovered(index % detail, Math.floor(index / detail))),
    );
    const size = mask.reduce((total, value) => total + value, 0);
    return { mask, size, stitch };
}

/**
 * Creates the templates of the shapes that are large enough for a whole cross.
 * @param detail The number of squares on each side of the cell.
 * @returns The templates of a full cell, and of each half of a cell.
 */
function createCrossTemplates(detail: number): StitchTemplate[] {
    const middle = detail / 2;
    return [
        createTemplate('cross', detail, () => true),
        createTemplate('cross', detail, x => x < middle),
        createTemplate('cross', detail, x => x >= middle),
        createTemplate('cross', detail, (_x, y) => y < middle),
        createTemplate('cross', detail, (_x, y) => y >= middle),
    ];
}

/**
 * Creates the templates of the shapes that cross the cell at an angle.
 * @param detail The number of squares on each side of the cell.
 * @returns The templates of the cells cut in half by a diagonal, and of the diagonal lines.
 */
function createDiagonalTemplates(detail: number): StitchTemplate[] {
    const last = detail - 1;
    const templates = [
        createTemplate('diagonalDown', detail, (x, y) => x <= y),
        createTemplate('diagonalDown', detail, (x, y) => x >= y),
        createTemplate('diagonalUp', detail, (x, y) => x + y <= last),
        createTemplate('diagonalUp', detail, (x, y) => x + y >= last),
    ];

    // A line does not always go through the corners of the cell, so it is also searched on each side of the diagonal.
    const maxShift = Math.floor(detail / 3);
    for (const thickness of [0, 1]) {
        for (let shift = -maxShift; shift <= maxShift; shift += 1) {
            templates.push(
                createTemplate('diagonalDown', detail, (x, y) => Math.abs(x - y - shift) <= thickness),
                createTemplate('diagonalUp', detail, (x, y) => Math.abs(x + y - last - shift) <= thickness),
            );
        }
    }
    return templates;
}

/**
 * Creates the templates of the thin shapes that follow the edges of the cell.
 * @param detail The number of squares on each side of the cell.
 * @param thickness The thickness of the shapes, in squares.
 * @returns The templates of the straight lines, and of the corners.
 */
function createEdgeTemplates(detail: number, thickness: number): StitchTemplate[] {
    const end = detail - thickness;
    const templates = [
        createTemplate('topLeft', detail, (x, y) => x < thickness || y < thickness),
        createTemplate('topRight', detail, (x, y) => x >= end || y < thickness),
        createTemplate('bottomRight', detail, (x, y) => x >= end || y >= end),
        createTemplate('bottomLeft', detail, (x, y) => x < thickness || y >= end),
    ];

    // A line can be anywhere in the cell: it is moved to the closest edge.
    for (let start = 0; start <= end; start += 1) {
        const isVerticalLine = (x: number) => x >= start && x < start + thickness;
        const isHorizontalLine = (_x: number, y: number) => y >= start && y < start + thickness;

        if (start <= end / 2) {
            templates.push(
                createTemplate('left', detail, isVerticalLine),
                createTemplate('top', detail, isHorizontalLine),
            );
        } else {
            templates.push(
                createTemplate('right', detail, isVerticalLine),
                createTemplate('bottom', detail, isHorizontalLine),
            );
        }
    }
    return templates;
}

/**
 * Creates the templates of every shape that a stitch can represent.
 * @param detail The number of squares on each side of a cell.
 * @returns The templates. When two of them match a shape as well, the first one is the best.
 */
export function createStitchTemplates(detail: number): StitchTemplate[] {
    const templates = [...createCrossTemplates(detail), ...createDiagonalTemplates(detail)];

    // From half of the cell, a line is thick enough for a cross.
    const thicknesses = new Set([1, Math.round(detail / 4)]);
    for (const thickness of thicknesses) {
        if (thickness > 0 && thickness < detail / 2) {
            templates.push(...createEdgeTemplates(detail, thickness));
        }
    }
    return templates;
}
