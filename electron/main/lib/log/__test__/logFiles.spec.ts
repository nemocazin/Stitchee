import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLogName, removeOldLogs } from '../logFiles';

describe('getLogName', () => {
    it('should contain the date and the time', () => {
        expect(getLogName(new Date(2027, 0, 31, 9, 5, 45))).toBe('2027-01-31_09-05-45.log');
    });
});

describe('removeOldLogs', () => {
    let folder = '';

    beforeEach(async () => {
        folder = await mkdtemp(path.join(tmpdir(), 'stitchee-'));
    });

    afterEach(async () => {
        await rm(folder, { force: true, recursive: true });
    });

    it('should only keep the last files, and never remove the other ones', async () => {
        const names = Array.from({ length: 12 }, (_item, day) => getLogName(new Date(2027, 0, day + 1)));
        for (const name of ['notes.log', ...names]) {
            await writeFile(path.join(folder, name), '');
        }
        expect((await removeOldLogs(folder)).isOk()).toBe(true);
        expect(await readdir(folder)).toEqual([...names.slice(2), 'notes.log']);
    });

    it('should report a folder that cannot be read', async () => {
        expect((await removeOldLogs(path.join(folder, 'missing'))).isErr()).toBe(true);
    });
});
