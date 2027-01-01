import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectFile } from '../projectFile.svelte';
import { UnsavedGuard } from '../unsavedGuard.svelte';
import { PatternProject } from '$lib/project/patternProject.svelte';

type Ipc = typeof window.ipc;

describe('UnsavedGuard', () => {
    const onWindowClose = vi.fn<Ipc['onWindowClose']>();
    const saveProject = vi.fn<Ipc['saveProject']>();
    const onContinue = vi.fn();
    const onCancel = vi.fn();
    let project: PatternProject;
    let guard: UnsavedGuard;

    /**
     * Tries to leave the page.
     * @returns True if it stays open.
     */
    function isKeptOpen(): boolean {
        const event = new Event('beforeunload', { cancelable: true });
        guard.handleUnload(event);
        return event.defaultPrevented;
    }

    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('ipc', { onWindowClose, saveProject });
        saveProject.mockResolvedValue({ location: { name: 'Cat', path: 'C:/Cat.stch' }, status: 'saved' });
        project = new PatternProject();
        guard = new UnsavedGuard(new ProjectFile(project));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should not ask anything without any change', async () => {
        await guard.run(onContinue, onCancel);
        expect(onContinue).toHaveBeenCalledOnce();
        expect(guard.isAsking).toBe(false);
        expect(isKeptOpen()).toBe(false);
    });

    it('should wait for the user before losing some changes', async () => {
        project.draw([0], Symbol('test'));
        await guard.run(onContinue, onCancel);
        expect(guard.isAsking).toBe(true);
        await guard.cancel();
        expect(guard.isAsking).toBe(false);
        expect(onCancel).toHaveBeenCalledOnce();
        expect(onContinue).not.toHaveBeenCalled();

        await guard.run(onContinue, onCancel);
        await guard.continueWithoutSaving();
        expect(onContinue).toHaveBeenCalledOnce();
        expect(saveProject).not.toHaveBeenCalled();
    });

    it('should only continue once the project is really saved', async () => {
        project.draw([0], Symbol('test'));
        saveProject.mockResolvedValueOnce({ status: 'canceled' });
        await guard.run(onContinue, onCancel);
        await guard.saveAndContinue();
        expect(onContinue).not.toHaveBeenCalled();
        expect(onCancel).toHaveBeenCalledOnce();

        await guard.run(onContinue, onCancel);
        await guard.saveAndContinue();
        expect(onContinue).toHaveBeenCalledOnce();
    });

    it('should keep the window open until the user agrees to close it', async () => {
        const close = vi.spyOn(window, 'close').mockReturnValue();
        guard.watchWindow();
        project.draw([0], Symbol('test'));

        // The app says that the window is being closed, and not reloaded.
        onWindowClose.mock.lastCall?.[0](undefined);
        expect(isKeptOpen()).toBe(true);
        expect(guard.isAsking).toBe(true);
        await guard.continueWithoutSaving();
        expect(close).toHaveBeenCalledOnce();
        expect(isKeptOpen()).toBe(false);
    });
});
