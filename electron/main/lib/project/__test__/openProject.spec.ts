import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { err, ok } from 'neverthrow';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openProject } from '../openProject';
import { saveProject } from '../saveProject';

const { showOpenDialog, showSaveDialog } = vi.hoisted(() => ({ showOpenDialog: vi.fn(), showSaveDialog: vi.fn() }));

vi.mock('electron', () => ({ dialog: { showOpenDialog, showSaveDialog } }));

describe('openProject', () => {
    let folder = '';

    beforeEach(async () => {
        vi.resetAllMocks();
        vi.spyOn(console, 'error').mockReturnValue();
        folder = await mkdtemp(path.join(tmpdir(), 'stitchee-'));
    });

    afterEach(async () => {
        await rm(folder, { force: true, recursive: true });
    });

    it('should open a file, which can then be replaced', async () => {
        const filePath = path.join(folder, 'Cat.stch');
        await writeFile(filePath, 'content');
        showOpenDialog.mockResolvedValue({ canceled: false, filePaths: [filePath] });
        expect(await openProject(null)).toEqual(
            ok({ data: Buffer.from('content'), location: { name: 'Cat', path: filePath } }),
        );
        const project = { data: new Uint8Array(), name: 'Cat', path: filePath };
        expect((await saveProject(null, project)).isOk()).toBe(true);
        expect(showSaveDialog).not.toHaveBeenCalled();
    });

    it('should report a file that cannot be read, and a canceled choice', async () => {
        showOpenDialog.mockResolvedValue({ canceled: false, filePaths: [path.join(folder, 'Lost.stch')] });
        expect(await openProject(null)).toEqual(err({ name: 'Lost', status: 'failed' }));
        showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] });
        expect(await openProject(null)).toEqual(err({ status: 'canceled' }));
    });
});
