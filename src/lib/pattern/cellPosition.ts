import { isInsideShape, type Pattern } from './pattern';

/** Distance between two tries when a cell is moved inside of a circle, in cells. */
const STEP = 0.25;

/**
 * The place of a cell in a pattern.
 * @property column Its column, from the left side.
 * @property row Its row, from the top side.
 */
export type CellPosition = {
    column: number;
    row: number;
};

/** The fabric of a pattern, without its stitches. */
export type Fabric = Pick<Pattern, 'columns' | 'rows' | 'shape'>;

/**
 * Finds the column and the row of a cell.
 * @param cell The number of the cell, counted row by row.
 * @param columns The number of cells in a row.
 * @returns The position of the cell.
 */
export function getCellPosition(cell: number, columns: number): CellPosition {
    return { column: cell % columns, row: Math.floor(cell / columns) };
}

/**
 * Finds the number of a cell from its column and its row.
 * @param position The position of the cell, which must be in the pattern.
 * @param columns The number of cells in a row.
 * @returns The number of the cell, counted row by row.
 */
export function getCell({ column, row }: CellPosition, columns: number): number {
    return row * columns + column;
}

/**
 * Checks if a cell is inside of the fabric.
 * @param fabric The fabric.
 * @param cell The number of the cell, counted row by row.
 * @returns False if it is in a corner around the circle.
 */
export function isCellInside({ columns, shape }: Fabric, cell: number): boolean {
    const { column, row } = getCellPosition(cell, columns);
    return isInsideShape(shape, column, row, columns);
}

/**
 * Moves a cell inside of the fabric, straight to the center of the circle.
 * @param fabric The fabric.
 * @param position The position of the cell, which can be in a corner around the circle.
 * @returns The first cell inside of the fabric, or the same one if it is already inside.
 */
export function moveInside({ columns, shape }: Fabric, position: CellPosition): CellPosition {
    if (isInsideShape(shape, position.column, position.row, columns)) {
        return position;
    }

    const radius = columns / 2;
    const x = position.column + 0.5 - radius;
    const y = position.row + 0.5 - radius;
    const cellDistance = Math.hypot(x, y);
    for (let distance = Math.min(radius, cellDistance); distance > 0; distance -= STEP) {
        const column = Math.floor(radius + (x / cellDistance) * distance);
        const row = Math.floor(radius + (y / cellDistance) * distance);
        if (isInsideShape(shape, column, row, columns)) {
            return { column, row };
        }
    }
    return { column: Math.floor(radius), row: Math.floor(radius) };
}

/**
 * Finds the corner of the path that joins two cells with a horizontal part and a vertical one.
 * @details The path starts with the horizontal part, unless it would leave the circle.
 * When both cells are inside of a circle, at least one of the two possible corners is inside too.
 * @param fabric The fabric.
 * @param start The first cell.
 * @param end The second cell.
 * @returns The position of the corner.
 */
export function findPathCorner({ columns, shape }: Fabric, start: CellPosition, end: CellPosition): CellPosition {
    if (isInsideShape(shape, end.column, start.row, columns)) {
        return { column: end.column, row: start.row };
    }
    return { column: start.column, row: end.row };
}
