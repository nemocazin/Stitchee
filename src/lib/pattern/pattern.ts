/** Shape of the fabric. */
export type PatternShape = 'circle' | 'square';

/** How a pattern is displayed: with full squares, or with the stitches to make. */
export type DisplayMode = 'pixels' | 'stitches';

/** Stitch along one edge of a cell, or along the two edges that meet in a corner. */
export type EdgeStitch = 'bottom' | 'bottomLeft' | 'bottomRight' | 'left' | 'right' | 'top' | 'topLeft' | 'topRight';

/** Stitch that does not fill the cell. From left to right, a diagonal goes either down or up. */
export type PartialStitch = EdgeStitch | 'diagonalDown' | 'diagonalUp';

/** Stitch to make in a cell. */
export type Stitch = PartialStitch | 'cross';

/**
 * The cells of a pattern that are made with the same stitch.
 * @property canvas The colors of the cells, with one pixel per cell. The other cells are transparent.
 * @property stitch The stitch of the cells.
 */
export type StitchLayer = {
    canvas: OffscreenCanvas;
    stitch: Stitch;
};

/**
 * A color of a pattern.
 * @property count The number of stitches of this color.
 * @property hex The color, as #RRGGBB.
 */
export type PatternColor = {
    count: number;
    hex: string;
};

/**
 * A cross stitch pattern.
 * @property canvas The stitches, with one pixel per stitch. Transparent pixels have no stitch.
 * @property colors Every color of the pattern, from the most to the least used.
 * @property columns The number of stitches in a row.
 * @property layers The same stitches, separated by type of stitch.
 * @property rows The number of stitches in a column.
 * @property shape The shape of the fabric.
 */
export type Pattern = {
    canvas: OffscreenCanvas;
    colors: PatternColor[];
    columns: number;
    layers: StitchLayer[];
    rows: number;
    shape: PatternShape;
};
