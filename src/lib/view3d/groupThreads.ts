import { Color } from 'three';
import { STITCH_LINES, type ThreadLine } from '$lib/pattern/drawing/drawStitches';
import { EMPTY_CELL, STITCHES, type Pattern } from '$lib/pattern/pattern';

/**
 * A piece of thread that is repeated in many cells.
 * @property isOver True if it goes over the other diagonal of a cross.
 * @property line The place of the thread in its cell.
 */
export type ThreadKind = {
    isOver: boolean;
    line: ThreadLine;
};

/**
 * All the threads of a pattern that have the same shape, so that they can be drawn at once.
 * @property colors The red, green and blue values of each thread, in linear light.
 * @property kind The shape of the threads.
 * @property offsets The horizontal and vertical positions of the top left corner of the cell of each thread.
 */
export type ThreadGroup = {
    colors: Float32Array;
    kind: ThreadKind;
    offsets: Float32Array;
};

/**
 * Lists the threads of each stitch.
 * @details The same object is used by all the stitches that share a thread, such as the left edge.
 * @returns The threads, by code of stitch.
 */
function listKinds(): ThreadKind[][] {
    const kinds: ThreadKind[] = [];
    const kindsByCode: ThreadKind[][] = [];
    for (const [index, stitch] of STITCHES.entries()) {
        kindsByCode[index + 1] = STITCH_LINES[stitch].map((line, position) => {
            const isOver = stitch === 'cross' && position === 1;
            const known = kinds.find(kind => kind.line === line && kind.isOver === isOver);
            if (known) {
                return known;
            }
            const kind = { isOver, line };
            kinds.push(kind);
            return kind;
        });
    }
    return kindsByCode;
}

const KINDS_BY_CODE = listKinds();

/**
 * Groups the threads of a pattern by shape.
 * @details The center of the pattern is at the origin, and the vertical axis goes up.
 * @param pattern The pattern.
 * @returns The groups that have at least one thread.
 */
export function groupThreads({ colorIndexes, columns, palette, rows, stitchCodes }: Pattern): ThreadGroup[] {
    // Count the threads first, since the size of the arrays cannot change.
    const counts = new Map<ThreadKind, number>();
    for (const code of stitchCodes) {
        if (code !== EMPTY_CELL) {
            for (const kind of KINDS_BY_CODE[code] ?? []) {
                counts.set(kind, (counts.get(kind) ?? 0) + 1);
            }
        }
    }
    const groups = new Map(
        Array.from(counts, ([kind, count]) => [
            kind,
            { colors: new Float32Array(count * 3), kind, length: 0, offsets: new Float32Array(count * 2) },
        ]),
    );

    const paletteColors = palette.map(({ hex }) => new Color(hex));
    for (const [cell, code] of stitchCodes.entries()) {
        const color = paletteColors[colorIndexes[cell] ?? 0];
        if (code !== EMPTY_CELL && color) {
            for (const kind of KINDS_BY_CODE[code] ?? []) {
                const group = groups.get(kind);
                if (group) {
                    color.toArray(group.colors, group.length * 3);
                    group.offsets[group.length * 2] = (cell % columns) - columns / 2;
                    group.offsets[group.length * 2 + 1] = rows / 2 - Math.floor(cell / columns);
                    group.length += 1;
                }
            }
        }
    }
    return Array.from(groups.values(), ({ colors, kind, offsets }) => ({ colors, kind, offsets }));
}
