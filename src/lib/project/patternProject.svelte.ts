import { EditHistory } from './editHistory.svelte';
import { Pencil } from './pencil.svelte';
import {
    DEFAULT_SETTINGS,
    getSettingsSize,
    isPatternChanged,
    type PatternSettings,
    type SettingsChange,
} from './patternSettings';
import { Recoloring, type RecoloringState } from './recoloring';
import { StitchClipboard } from './selection/stitchClipboard';
import { StitchMover } from './selection/stitchMover.svelte';
import { StitchSelection } from './selection/stitchSelection.svelte';
import type { LoadedImage } from '$lib/image/loadImage';
import { createBlankPattern } from '$lib/pattern/creation/createBlankPattern';
import { createPattern, type PatternError } from '$lib/pattern/creation/createPattern';
import { getDefaultResolution } from '$lib/pattern/creation/patternSize';
import { createCellColorEdit, createDrawEdit, createEraseEdit, createStitchEdit } from '$lib/pattern/editing/drawEdits';
import { createColorFillEdit, createFillEdit } from '$lib/pattern/editing/fillEdits';
import { createPaletteEdit } from '$lib/pattern/editing/paletteEdit';
import { EMPTY_CELL, type Pattern, type Stitch } from '$lib/pattern/pattern';
import { formatDuration, log } from '$lib/shared/log';

/**
 * Everything that must be saved to open a project again.
 * @property hasCellEdits True if the content of some cells has been changed by hand.
 * @property pattern The pattern, with all its edits.
 * @property recoloring The colors of the image that the user has replaced.
 * @property settings The settings of the pattern. The image is saved as its original file, and not decoded.
 */
export type ProjectSnapshot = {
    hasCellEdits: boolean;
    pattern: Pattern;
    recoloring: RecoloringState;
    settings: Omit<PatternSettings, 'image'>;
};

/**
 * The pattern of the user: it is blank or created from an image, then edited by hand.
 * @property clipboard The copied stitches.
 * @property error The reason why the pattern cannot be created, if any.
 * @property history The edits of the pattern.
 * @property mover Moves the selected stitches.
 * @property pattern The current pattern, or undefined if it cannot be created.
 * @property pencil The stitch and the color to draw.
 * @property pendingChange New settings that would discard the edited stitches. They wait for the user to agree.
 * @property selection The selected stitches.
 * @property settings The settings of the pattern.
 * @property startId Identifies what the project was started from. It changes with each new image and opened project.
 */
export class PatternProject {
    #settings = $state.raw(DEFAULT_SETTINGS);
    #error = $state.raw<PatternError>();
    #pendingChange = $state.raw<SettingsChange>();
    #startId = $state.raw(Symbol('start'));

    readonly history = new EditHistory();
    readonly pattern = $derived(this.history.pattern);
    readonly pencil = new Pencil(() => this.pattern?.palette ?? []);
    readonly selection = new StitchSelection(() => this.pattern);
    readonly clipboard = new StitchClipboard(this.history, this.selection);
    readonly mover = new StitchMover(this.history, this.selection);

    // The colors of the image that the user has replaced.
    readonly #recoloring = new Recoloring();

    /** Creates a project with a blank pattern. */
    constructor() {
        this.#createPattern();
    }

    get settings(): PatternSettings {
        return this.#settings;
    }

    get error(): PatternError | undefined {
        return this.#error;
    }

    get pendingChange(): SettingsChange | undefined {
        return this.#pendingChange;
    }

    get startId(): symbol {
        return this.#startId;
    }

    /**
     * Gives everything that must be saved.
     * @returns The state of the project, or undefined if there is no pattern.
     */
    createSnapshot(): ProjectSnapshot | undefined {
        if (!this.pattern) {
            return undefined;
        }
        const { image: _image, ...settings } = this.#settings;
        return {
            hasCellEdits: this.history.hasCellEdits,
            pattern: this.pattern,
            recoloring: this.#recoloring.getState(),
            settings,
        };
    }

    /**
     * Replaces the project with a saved one, and starts a new history.
     * @param snapshot The state of the saved project.
     * @param image Its decoded image, if it has one.
     */
    restore({ hasCellEdits, pattern, recoloring, settings }: ProjectSnapshot, image: ImageBitmap | undefined): void {
        const previousImage = this.#settings.image;
        this.cancelChange();
        this.#settings = { ...settings, image };
        this.#error = undefined;
        this.#startId = Symbol('start');
        this.#recoloring.restore(recoloring);
        this.pencil.reset();
        this.selection.clear();
        this.history.reset(pattern, hasCellEdits);

        // Free the memory of the previous image, now that it is no longer used.
        previousImage?.close();
    }

    /**
     * Checks if something made by the user would be lost with another project.
     * @returns True if some stitches or some colors have been changed by hand.
     */
    hasEdits(): boolean {
        return this.history.canUndo || this.history.hasCellEdits || this.#recoloring.hasColors();
    }

    /**
     * Replaces the project with a new pattern, created from an image. The size and the colors are chosen again.
     * @param image The image to convert.
     * @param fileName The name of its file.
     */
    startFromImage({ bitmap, file }: LoadedImage, fileName: string): void {
        this.#start({
            ...this.#settings,
            fileName,
            image: bitmap,
            imageFile: file,
            resolution: getDefaultResolution(bitmap),
        });
    }

    /** Replaces the project with a blank pattern, with the default settings. */
    startBlank(): void {
        this.#start(DEFAULT_SETTINGS);
    }

    /**
     * Changes some settings, and creates the pattern again if it uses them.
     * @details If some stitches have been edited, the change waits until it is confirmed.
     * @param change The settings to change.
     */
    changeSettings(change: SettingsChange): void {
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
     * Draws in some cells with the pencil, and in their reflections if it has a mirror.
     * @param cells The positions of the cells.
     * @param group Identifies the changes to undo together. They must contain all the cells of the previous ones.
     */
    draw(cells: number[], group: symbol): void {
        const { color, mirror, stitch } = this.pencil;
        this.history.edit(pattern => createDrawEdit(pattern, cells, stitch, color, mirror), group);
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

    /** Copies the selected stitches, then removes them. */
    cutSelection(): void {
        this.clipboard.copy();
        this.eraseSelection();
    }

    /**
     * Starts another pattern, without anything from the previous one.
     * @param settings The settings of the new pattern.
     */
    #start(settings: PatternSettings): void {
        const previousImage = this.#settings.image;
        this.cancelChange();
        this.#settings = settings;
        this.#startId = Symbol('start');
        this.#recoloring.clear();
        this.pencil.reset();
        this.#createPattern();

        // Free the memory of the previous image, now that it is no longer used.
        previousImage?.close();
    }

    /**
     * Applies new settings, then creates the pattern again.
     * @param change The settings to change.
     */
    #applySettings(change: SettingsChange): void {
        this.#settings = { ...this.#settings, ...change };
        this.#recoloring.save(this.pattern?.palette ?? []);
        this.#createPattern();
    }

    /** Creates the pattern from the settings, and starts a new history. */
    #createPattern(): void {
        const { image, maxColors, resolution, shape } = this.#settings;
        const startTime = performance.now();
        let pattern: Pattern | undefined;
        this.#error = undefined;
        if (image) {
            createPattern(image, resolution, shape, maxColors).match(
                originalPattern => {
                    pattern = this.#recoloring.apply(originalPattern);
                },
                error => {
                    this.#error = error;
                },
            );
        } else {
            pattern = createBlankPattern(getSettingsSize(this.#settings), shape);
        }

        if (pattern) {
            const { columns, palette, rows } = pattern;
            const duration = formatDuration(startTime);
            log.info(`Pattern created: ${shape}, ${columns} × ${rows}, ${palette.length} colors, in ${duration}.`);
        }
        this.selection.clear();
        this.history.reset(pattern);
    }
}
