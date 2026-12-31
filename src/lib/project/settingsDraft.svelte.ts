import type { PatternSettings } from './patternSettings';

/** Time without any change after which the settings are applied, in milliseconds. */
const APPLY_DELAY = 150;

/**
 * The settings shown to the user, which can be ahead of the ones of the pattern.
 * @details Creating a pattern from an image is slow. While a slider moves, only the settings follow it:
 * the pattern is created once the slider stops.
 * @property settings The settings of the pattern, with the changes that are not applied yet.
 */
export class SettingsDraft {
    #change = $state.raw<Partial<PatternSettings>>({});
    #timer: ReturnType<typeof setTimeout> | undefined;

    readonly #getSettings: () => PatternSettings;
    readonly #onApply: (change: Partial<PatternSettings>) => void;

    readonly settings: PatternSettings = $derived.by(() => ({ ...this.#getSettings(), ...this.#change }));

    /**
     * Creates a draft without any change.
     * @param getSettings Gives the settings of the pattern.
     * @param onApply Called with the settings to change in the pattern.
     */
    constructor(getSettings: () => PatternSettings, onApply: (change: Partial<PatternSettings>) => void) {
        this.#getSettings = getSettings;
        this.#onApply = onApply;
    }

    /**
     * Changes some settings at once, along with the ones that were waiting.
     * @param change The settings to change.
     */
    apply(change: Partial<PatternSettings>): void {
        const allChanges = { ...this.#change, ...change };
        this.cancel();
        this.#onApply(allChanges);
    }

    /**
     * Shows new settings, then applies them once they stop changing.
     * @param change The settings to change.
     */
    applyLater(change: Partial<PatternSettings>): void {
        clearTimeout(this.#timer);
        this.#change = { ...this.#change, ...change };
        this.#timer = setTimeout(() => {
            this.apply({});
        }, APPLY_DELAY);
    }

    /** Forgets the changes that are not applied yet. */
    cancel(): void {
        clearTimeout(this.#timer);
        this.#change = {};
    }
}
