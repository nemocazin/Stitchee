import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import type { ThreadKind } from './groupThreads';

/** Thickness of a thread compared to its width. It is flat, since it is made of several strands side by side. */
const FLATNESS = 0.6;

const DIAGONAL_RADIUS = 0.2;
const EDGE_RADIUS = 0.12;

/** Space between the end of a diagonal and the corner of the cell, where the hole of the fabric is. */
const CORNER_MARGIN = 0.03;

/**
 * How round a thread is.
 * @property around The number of sides of the thread.
 * @property along The number of parts between its two ends.
 */
type Detail = {
    along: number;
    around: number;
};

/**
 * Chooses how round the threads are, so that a large pattern stays smooth to move.
 * @param threadCount The number of threads of the pattern.
 * @returns The detail of each thread.
 */
export function getDetail(threadCount: number): Detail {
    if (threadCount > 400_000) {
        return { along: 4, around: 3 };
    }
    if (threadCount > 60_000) {
        return { along: 8, around: 5 };
    }
    return { along: 16, around: 8 };
}

/**
 * Moves the end of a diagonal to the corner of its cell. In the flat view, it stops before.
 * @param position The horizontal or vertical position, from 0 to 1.
 * @returns The position next to the closest side.
 */
function moveToCorner(position: number): number {
    if (position < 0.5) {
        return CORNER_MARGIN;
    }
    return 1 - CORNER_MARGIN;
}

/**
 * Creates the shape of a thread: it comes out of the fabric, then goes back into it.
 * @param kind The thread to create.
 * @param detail How round it is.
 * @returns The shape, from the top left corner of the cell. The fabric is at the height 0.
 */
export function createThreadGeometry({ isOver, line }: ThreadKind, { along, around }: Detail): TubeGeometry {
    let { end, start } = line;
    let radius = EDGE_RADIUS;
    if (start[0] !== end[0] && start[1] !== end[1]) {
        radius = DIAGONAL_RADIUS;
        start = [moveToCorner(start[0]), moveToCorner(start[1])];
        end = [moveToCorner(end[0]), moveToCorner(end[1])];
    }
    const [startX, startY] = start;
    const [endX, endY] = end;

    // Leave enough space for the thread below.
    let middleHeight = radius * 0.75;
    if (isOver) {
        middleHeight = radius * 2.4;
    }

    const steps = [
        [0, -radius * 1.2],
        [0.12, radius * 0.4],
        [0.5, middleHeight],
        [0.88, radius * 0.4],
        [1, -radius * 1.2],
    ] as const;
    const points = steps.map(
        ([progress, height]) =>
            new Vector3(startX + (endX - startX) * progress, -(startY + (endY - startY) * progress), height),
    );
    const geometry = new TubeGeometry(new CatmullRomCurve3(points), along, radius, around);
    geometry.scale(1, 1, FLATNESS);
    return geometry;
}
