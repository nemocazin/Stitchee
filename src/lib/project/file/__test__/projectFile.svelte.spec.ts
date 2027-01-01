import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectFile } from '../projectFile.svelte';
import { loadImage } from '$lib/image/loadImage';
import { PatternProject } from '$lib/project/patternProject.svelte';

type Ipc = typeof window.ipc;

/**
 * Imports an image with a red half and a blue half.
 * @param project The project that receives the image.
 */
async function importImage(project: PatternProject): Promise<void> {
    const canvas = new OffscreenCanvas(20, 10);
    const context = canvas.getContext('2d');
    if (context) {
        context.fillStyle = '#ff0000';
        context.fillRect(0, 0, 10, 10);
        context.fillStyle = '#0000ff';
        context.fillRect(10, 0, 10, 10);
    }
    const image = (await loadImage(new File([await canvas.convertToBlob()], 'flag.png')))._unsafeUnwrap();
    project.startFromImage(image, 'flag.png');
}

describe('ProjectFile', () => {
    const location = { name: 'Cat', path: 'C:/Cat.stch' };
    const openProject = vi.fn<Ipc['openProject']>();
    const saveProject = vi.fn<Ipc['saveProject']>();
    let project: PatternProject;
    let file: ProjectFile;

    /** Makes the next opened file the last saved one. */
    function reopenLastFile(): void {
        const data = saveProject.mock.lastCall?.[0].data ?? new Uint8Array();
        openProject.mockResolvedValue({ data, location, status: 'opened' });
    }

    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('ipc', { openProject, saveProject });
        saveProject.mockResolvedValue({ location, status: 'saved' });
        project = new PatternProject();
        file = new ProjectFile(project);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should open a saved project exactly as it was', async () => {
        await importImage(project);
        project.changeSettings({ shape: 'circle' });
        project.changePaletteColor(0, '#00FF00');
        project.draw([44, 45], Symbol('test'));
        const { pattern, settings } = project;
        expect(await file.save()).toBe(true);
        expect(saveProject.mock.lastCall?.[0]).toMatchObject({ name: 'flag', path: undefined });

        reopenLastFile();
        const otherProject = new PatternProject();
        const otherFile = new ProjectFile(otherProject);
        await otherFile.open();
        expect(otherProject.pattern).toEqual(pattern);
        expect(otherProject.settings).toMatchObject({ fileName: 'flag.png', resolution: settings.resolution });
        expect(otherProject.settings.image).toMatchObject({ height: 10, width: 20 });
        expect(otherFile.name).toBe('Cat');
        expect(otherFile.hasUnsavedChanges).toBe(false);
        expect(otherProject.history.canUndo).toBe(false);

        // The stitches drawn before the project was saved are still protected, and the new color is still used.
        otherProject.changeSettings({ shape: 'square' });
        expect(otherProject.pendingChange).toEqual({ shape: 'square' });
        otherProject.confirmChange();
        expect(otherProject.pattern?.palette.map(({ hex }) => hex)).toContain('#00FF00');
        expect(otherProject.pattern?.palette).toHaveLength(2);
    });

    it('should open a blank project', async () => {
        project.changeSettings({ blankColumns: 12, blankRows: 7 });
        project.draw([3], Symbol('test'));
        const { pattern } = project;
        await file.save();
        reopenLastFile();
        await importImage(project);
        await file.open();
        expect(project.pattern).toEqual(pattern);
        expect(project.settings).toMatchObject({ blankColumns: 12, blankRows: 7, image: undefined });
    });

    it('should know if the changes are saved', async () => {
        expect(file.hasUnsavedChanges).toBe(false);
        project.draw([0], Symbol('test'));
        expect(file.hasUnsavedChanges).toBe(true);
        await file.save();
        expect(file.hasUnsavedChanges).toBe(false);

        project.draw([1], Symbol('test'));
        expect(file.hasUnsavedChanges).toBe(true);
        project.history.undo();
        expect(file.hasUnsavedChanges).toBe(false);
        project.history.undo();
        expect(file.hasUnsavedChanges).toBe(true);
    });

    it('should replace its file, but never with another image', async () => {
        await file.save();
        await file.save();
        expect(saveProject.mock.lastCall?.[0].path).toBe(location.path);
        await file.saveAs();
        expect(saveProject.mock.lastCall?.[0].path).toBeUndefined();

        await importImage(project);
        expect(file.name).toBeUndefined();
        await file.save();
        expect(saveProject.mock.lastCall?.[0].path).toBeUndefined();
    });

    it('should start a blank project, without any file', async () => {
        await importImage(project);
        project.changeSettings({ shape: 'circle' });
        await file.save();
        file.createNew();
        expect(project.settings).toEqual(new PatternProject().settings);
        expect(project.pattern).toMatchObject({ columns: 50, palette: [], rows: 50 });
        expect(project.history.canUndo).toBe(false);
        expect(file).toMatchObject({ hasUnsavedChanges: false, name: undefined });

        // The previous file is not replaced.
        await file.save();
        expect(saveProject.mock.lastCall?.[0]).toMatchObject({ name: 'My pattern', path: undefined });
    });

    it('should keep the project when a file cannot be used', async () => {
        const { pattern } = project;
        openProject.mockResolvedValue({ data: new Uint8Array([1, 2, 3]), location, status: 'opened' });
        await file.open();
        expect(file.failure).toEqual({ name: 'Cat', reason: 'damaged' });
        openProject.mockResolvedValue({ name: 'Lost', status: 'failed' });
        await file.open();
        expect(file.failure).toEqual({ name: 'Lost', reason: 'unreadable' });
        expect(project.pattern).toBe(pattern);

        file.dismissFailure();
        saveProject.mockResolvedValue({ name: 'Cat', status: 'failed' });
        expect(await file.save()).toBe(false);
        expect(file.failure).toEqual({ name: 'Cat', reason: 'unwritable' });
        expect(file.isBusy).toBe(false);
    });
});
