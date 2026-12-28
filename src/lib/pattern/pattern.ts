/** Shape of the fabric. */
export type PatternShape = 'circle' | 'square';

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
 * @property rows The number of stitches in a column.
 * @property shape The shape of the fabric.
 */
export type Pattern = {
    canvas: OffscreenCanvas;
    colors: PatternColor[];
    columns: number;
    rows: number;
    shape: PatternShape;
};
