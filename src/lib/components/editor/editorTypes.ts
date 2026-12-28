/**
 * A position relative to the center of the view, in pixels.
 * @property x The horizontal position.
 * @property y The vertical position.
 */
export type Point = {
    x: number;
    y: number;
};

/** 1 to zoom in, -1 to zoom out. */
export type ZoomDirection = 1 | -1;

/** What the pointer does on the pattern. */
export type Tool = 'draw' | 'erase' | 'move' | 'pick';
