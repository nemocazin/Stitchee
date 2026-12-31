import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type PatternSettings } from '../patternSettings';
import { SettingsDraft } from '../settingsDraft.svelte';

describe('SettingsDraft', () => {
    let changes: Partial<PatternSettings>[];
    let draft: SettingsDraft;

    beforeEach(() => {
        vi.useFakeTimers();
        changes = [];
        draft = new SettingsDraft(
            () => DEFAULT_SETTINGS,
            change => {
                changes.push(change);
            },
        );
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should show the changes at once, but only apply the last ones', () => {
        for (const resolution of [80, 60, 40]) {
            draft.applyLater({ resolution });
            expect(draft.settings.resolution).toBe(resolution);
            vi.advanceTimersByTime(100);
        }
        expect(changes).toEqual([]);

        vi.advanceTimersByTime(100);
        expect(changes).toEqual([{ resolution: 40 }]);

        // The settings of the pattern are shown again, since the change can be refused.
        expect(draft.settings).toEqual(DEFAULT_SETTINGS);
    });

    it('should apply the waiting changes along with an immediate one', () => {
        draft.applyLater({ resolution: 40 });
        draft.apply({ shape: 'circle' });
        expect(changes).toEqual([{ resolution: 40, shape: 'circle' }]);
        vi.advanceTimersByTime(1000);
        expect(changes).toHaveLength(1);
    });

    it('should forget the waiting changes', () => {
        draft.applyLater({ maxColors: 5 });
        draft.cancel();
        vi.advanceTimersByTime(1000);
        expect(changes).toEqual([]);
        expect(draft.settings).toEqual(DEFAULT_SETTINGS);
    });
});
