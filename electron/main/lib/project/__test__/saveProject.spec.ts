import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { err, ok, type Result } from 'neverthrow';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FileLocation, ProjectFileError } from '../projectLocation';
import { saveProject } from '../saveProject';

const { showSaveDialog } = vi.hoisted(() => ({ showSaveDialog: vi.fn() }));

vi.mock('electron', () => ({ dialog: { showSaveDialog } }));

describe('saveProject', () => {
    let folder = '';

    /**
     * Saves a project, as the page does.
     * @param content The content of the file.
     * @param filePath The file to replace, if any.
     * @returns The response.
     */
    async function save(content: string, filePath?: string): Promise<Result<FileLocation, ProjectFileError>> {
        const request = { data: new TextEncoder().encode(content), name: 'Cat', path: filePath };
        return await saveProject(null, request);
    }

    beforeEach(async () => {
        vi.resetAllMocks();
        vi.spyOn(console, 'error').mockReturnValue();
        folder = await mkdtemp(path.join(tmpdir(), 'stitchee-'));
    });

    afterEach(async () => {
        await rm(folder, { force: true, recursive: true });
    });

    it('should ask where to save, then replace the same file', async () => {
        const filePath = path.join(folder, 'Cat.stch');
        showSaveDialog.mockResolvedValue({ canceled: false, filePath: path.join(folder, 'Cat') });
        expect(await save('first')).toEqual(ok({ name: 'Cat', path: filePath }));
        expect((await save('second', filePath)).isOk()).toBe(true);
        expect(showSaveDialog).toHaveBeenCalledOnce();
        expect(await readFile(filePath, 'utf8')).toBe('second');
        expect(await readdir(folder)).toEqual(['Cat.stch']);
    });

    it('should never write in a file that the user has not chosen', async () => {
        const filePath = path.join(folder, 'other.txt');
        await writeFile(filePath, 'untouched');
        showSaveDialog.mockResolvedValue({ canceled: true, filePath: '' });
        expect(await save('replaced', filePath)).toEqual(err({ status: 'canceled' }));
        expect(await readFile(filePath, 'utf8')).toBe('untouched');
    });

    it('should report a file that cannot be written, without leaving anything behind', async () => {
        const filePath = path.join(folder, 'Cat.stch');
        await mkdir(filePath);
        showSaveDialog.mockResolvedValue({ canceled: false, filePath });
        expect(await save('content')).toEqual(err({ name: 'Cat', status: 'failed' }));
        expect(await readdir(folder)).toEqual(['Cat.stch']);
    });
});
