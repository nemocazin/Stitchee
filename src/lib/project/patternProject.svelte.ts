import { SvelteMap } from 'svelte/reactivity';
import { EditHistory } from './editHistory.svelte';
import { Pencil } from './pencil.svelte';
import { StitchSelection } from './stitchSelection.svelte';
import { createBlankPattern } from '$lib/pattern/creation/createBlankPattern';
import { createPattern, getDefaultResolution, type PatternError } from '$lib/pattern/creation/createPattern';
import {
    createCellColorEdit,
    createColorFillEdit,
    createDrawEdit,
    createEraseEdit,
    createFillEdit,
    createPaletteEdit,
    createPasteEdit,
    createStitchEdit,
} from '$lib/pattern/editing/createEdits';
import { recolorPattern } from '$lib/pattern/editing/recolorPattern';
import { copyStitches, listPastedCells, placeClip, type StitchClip } from '$lib/pattern/editing/stitchClip';
import { EMPTY_CELL, type Pattern, type PatternColor, type PatternShape, type Stitch } from '$lib/pattern/pattern';

/**
 * What a pattern is created from.
 * @property blankSize The number of stitches on each side of a blank pattern. It is not used with an image.
 * @property fileName The name of the file of the image, if any.
 * @property image The image to convert, or undefined to start from a blank pattern.
 * @property maxColors The maximum number of colors to keep from the image. It is not used without one.
 * @property resolution The percentage of the pixels of the image to keep on each side. It is not used without one.
 * @property shape The shape of the pattern.
 */
export type PatternSettings = {
    blankSize: number;
    fileName: string | undefined;
    image: ImageBitmap | undefined;
    maxColors: number;
    resolution: number;
    shape: PatternShape;
};

/** The settings that change a blank pattern. */
const BLANK_PATTERN_SETTINGS: (keyof PatternSettings)[] = ['blankSize', 'image', 'shape'];

/** The settings that change a pattern created from an image. */
const IMAGE_PATTERN_SETTINGS: (keyof PatternSettings)[] = ['image', 'maxColors', 'resolution', 'shape'];

/**
 * Checks if new settings give a different pattern.
 * @param oldSettings The settings of the current pattern.
 * @param newSettings The settings to compare.
 * @returns False if only settings that are not used by the pattern are different.
 */
function isPatternChanged(oldSettings: PatternSettings, newSettings: PatternSettings): boolean {
    let usedSettings = BLANK_PATTERN_SETTINGS;
    if (newSettings.image) {
        usedSettings = IMAGE_PATTERN_SETTINGS;
    }
    return usedSettings.some(name => newSettings[name] !== oldSettings[name]);
}

/**
 * The pattern of the user: it is blank or created from an image, then edited by hand.
 * @property canPaste True if some stitches have been copied.
 * @property error The reason why the pattern cannot be created, if any.
 * @property history The edits of the pattern.
 * @property pattern The current pattern, or undefined if it cannot be created.
 * @property pencil The stitch and the color to draw.
 * @property pendingChange New settings that would discard the edited stitches. They wait for the user to agree.
 * @property selection The selected stitches.
 * @property settings The settings of the pattern.
 */
export class PatternProject {
    #settings = $state.raw<PatternSettings>({
        blankSize: 50,
        fileName: undefined,
        image: undefined,
        maxColors: 20,
        resolution: 100,
        shape: 'square',
    });
    #error = $state.raw<PatternError>();
    #pendingChange = $state.raw<Partial<PatternSettings>>();

    readonly history = new EditHistory();
    readonly pattern = $derived(this.history.pattern);
    readonly pencil = new Pencil(() => this.pattern?.palette ?? []);
    readonly selection = new StitchSelection(() => this.pattern);

    // Copied stitches. They are kept when the pattern is created again, so they can be pasted in another one.
    #clip: StitchClip | undefined;

    // Colors chosen by the user, by original color. They are applied again each time the pattern is created.
    readonly #newColors = new SvelteMap<string, string>();

    // Palette of the created pattern, before and after the colors of the user are applied.
    #originalPalette: PatternColor[] = [];
    #initialPalette: PatternColor[] = [];

    /** Creates a project with a blank pattern. */
    constructor() {
        this.#createPattern();
    }

    get canPaste(): boolean {
        return this.#clip !== undefined;
    }

    get settings(): PatternSettings {
        return this.#settings;
    }

    get error(): PatternError | undefined {
        return this.#error;
    }

    get pendingChange(): Partial<PatternSettings> | undefined {
        return this.#pendingChange;
    }

    /**
     * Changes some settings, and creates the pattern again if it uses them.
     * @details If some stitches have been edited, the change waits until it is confirmed.
     * @param change The settings to change. The resolution is chosen automatically for a new image.
     */
    changeSettings(change: Partial<PatternSettings>): void {
        const newSettings = { ...this.#settings, ...change };
        if (!isPatternChanged(this.#settings, newSettings)) {
            this.#settings = newSettings;
        } else if (this.history.hasCellEdits) {
            this.#pendingChange = change;
        } else {
            this.#applySettings(change);
        }
    }

    /** Applies the pending settings, and discards the edited stitches. */
    confirmChange(): void {
        const change = this.#pendingChange;
        this.#pendingChange = undefined;
        if (change) {
            this.#applySettings(change);
        }
    }

    /** Keeps the current settings and the edited stitches. */
    cancelChange(): void {
        // Free the memory of the image, since it will not be used.
        this.#pendingChange?.image?.close();
        this.#pendingChange = undefined;
    }

    /**
     * Changes a color of the palette.
     * @param index The position of the color in the palette.
     * @param hex The new color, as #RRGGBB.
     * @param group Identifies the changes to undo together.
     */
    changePaletteColor(index: number, hex: string, group?: symbol): void {
        const oldHex = this.pattern?.palette[index]?.hex;
        this.history.edit(pattern => createPaletteEdit(pattern, index, hex), group);
        if (oldHex !== undefined) {
            this.pencil.followColor(oldHex, hex, group);
        }
    }

    /**
     * Changes the type of the selected stitches.
     * @param stitch The new stitch.
     */
    changeSelectedStitches(stitch: Stitch): void {
        this.history.edit(pattern => createStitchEdit(pattern, this.selection.cells, stitch));
    }

    /**
     * Changes the color of the selected stitches only.
     * @param hex The new color, as #RRGGBB.
     * @param group Identifies the changes to undo together.
     */
    changeSelectedColor(hex: string, group?: symbol): void {
        const cells = this.selection.cells;
        this.history.edit(pattern => createCellColorEdit(pattern, cells, hex), group);
    }

    /**
     * Draws in some cells with the pencil.
     * @param cells The positions of the cells.
     * @param group Identifies the changes to undo together. They must contain all the cells of the previous ones.
     */
    draw(cells: number[], group: symbol): void {
        const { color, stitch } = this.pencil;
        this.history.edit(pattern => createDrawEdit(pattern, cells, stitch, color), group);
    }

    /**
     * Draws in all the cells of the same color with the stitch and the color of the pencil.
     * @param cell The position of a cell of this color. If it is empty, all the empty cells are filled.
     */
    fillColor(cell: number): void {
        const { color, stitch } = this.pencil;
        this.history.edit(pattern => createColorFillEdit(pattern, cell, stitch, color));
    }

    /** Draws in all the cells with the stitch and the color of the pencil. */
    fill(): void {
        const { color, stitch } = this.pencil;
        this.history.edit(pattern => createFillEdit(pattern, stitch, color));
    }

    /**
     * Makes some cells empty.
     * @param cells The positions of the cells.
     * @param group Identifies the changes to undo together. They must contain all the cells of the previous ones.
     */
    erase(cells: number[], group: symbol): void {
        this.history.edit(pattern => createEraseEdit(pattern, cells), group);
    }

    /**
     * Takes the color of a stitch for the pencil.
     * @param cell The position of the stitch. Nothing changes if the cell is empty.
     */
    pickColor(cell: number): void {
        const { colorIndexes, palette, stitchCodes } = this.pattern ?? {};
        const color = palette?.[colorIndexes?.[cell] ?? 0];
        if (color && (stitchCodes?.[cell] ?? EMPTY_CELL) !== EMPTY_CELL) {
            this.pencil.pickColor(color.hex);
        }
    }

    /** Removes the selected stitches. */
    eraseSelection(): void {
        this.history.edit(pattern => createEraseEdit(pattern, this.selection.cells));
        this.selection.clear();
    }

    /** Copies the selected stitches. Without any, the previous copy is kept. */
    copySelection(): void {
        const { cells } = this.selection;
        if (this.pattern && cells.length > 0) {
            this.#clip = copyStitches(this.pattern, cells);
        }
    }

    /** Copies the selected stitches, then removes them. */
    cutSelection(): void {
        this.copySelection();
        this.eraseSelection();
    }

    /**
     * Pastes the copied stitches, then selects them.
     * @param cell The position of the cell that receives their top left corner.
     */
    paste(cell: number): void {
        const clip = this.#clip;
        if (this.pattern && clip) {
            const placement = placeClip(this.pattern, clip, cell);
            this.history.edit(pattern => createPasteEdit(pattern, clip, placement));
            this.selection.selectCells(listPastedCells(this.pattern, clip, placement));
        }
    }

    /**
     * Applies new settings, then creates the pattern again.
     * @param change The settings to change.
     */
    #applySettings(change: Partial<PatternSettings>): void {
        const previousImage = this.#settings.image;
        this.#settings = { ...this.#settings, ...change };

        if (change.image) {
            this.#settings = { ...this.#settings, resolution: getDefaultResolution(change.image) };
            this.#newColors.clear();
            this.pencil.reset();

            // Free the memory of the previous image, now that it is no longer used.
            previousImage?.close();
        } else {
            this.#saveNewColors();
        }
        this.#createPattern();
    }

    /** Remembers the colors of the palette that the user has changed since the pattern was created. */
    #saveNewColors(): void {
        for (const [index, { hex: originalHex }] of this.#originalPalette.entries()) {
            const hex = this.pattern?.palette[index]?.hex;
            if (hex !== undefined && hex !== this.#initialPalette[index]?.hex) {
                this.#newColors.set(originalHex, hex);
            }
        }
    }

    /** Creates the pattern from the settings, and starts a new history. */
    #createPattern(): void {
        const { blankSize, image, maxColors, resolution, shape } = this.#settings;
        let pattern: Pattern | undefined;
        this.#error = undefined;
        this.#originalPalette = [];
        if (image) {
            createPattern(image, resolution, shape, maxColors).match(
                originalPattern => {
                    this.#originalPalette = originalPattern.palette;
                    pattern = recolorPattern(originalPattern, this.#newColors);
                },
                error => {
                    this.#error = error;
                },
            );
        } else {
            pattern = createBlankPattern(blankSize, shape);
        }

        this.#initialPalette = pattern?.palette ?? [];
        this.selection.clear();
        this.history.reset(pattern);
    }
}
