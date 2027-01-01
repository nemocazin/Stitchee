import { err } from 'neverthrow';
import { describe, expect, it } from 'vitest';
import { decodeProject, encodeProject } from '../projectContent';
import { FILE_VERSION, parseHeader } from '../projectHeader';
import { EMPTY_CELL, getStitchCode } from '$lib/pattern/pattern';
import type { ProjectSnapshot } from '$lib/project/patternProject.svelte';

const PROJECT: ProjectSnapshot = {
    hasCellEdits: true,
    pattern: {
        colorIndexes: new Uint16Array([0, 1, 0, 0, 1, 0]),
        columns: 3,
        palette: [
            { count: 3, hex: '#FF0000' },
            { count: 2, hex: '#0000FF' },
        ],
        rows: 2,
        shape: 'square',
        stitchCodes: new Uint8Array([1, getStitchCode('bottomLeft'), 1, EMPTY_CELL, 2, 1]),
    },
    recoloring: { initialColors: ['#FF0000'], newColors: [['#00FF00', '#FF0000']], originalColors: ['#00FF00'] },
    settings: {
        blankColumns: 3,
        blankRows: 2,
        fileName: undefined,
        imageFile: undefined,
        maxColors: 20,
        resolution: 33.3,
        shape: 'square',
    },
};

/**
 * Writes a project, then reads it.
 * @param project The project.
 * @returns The project that is read, or an error.
 */
async function reopen(project: ProjectSnapshot): Promise<Awaited<ReturnType<typeof decodeProject>>> {
    return await decodeProject((await encodeProject(project))._unsafeUnwrap());
}

describe('projectContent', () => {
    it('should give the same project back', async () => {
        expect((await reopen(PROJECT))._unsafeUnwrap()).toEqual(PROJECT);
    });

    it('should keep the original file of the image', async () => {
        const imageFile = new Blob([new Uint8Array([5, 0, 255])], { type: 'image/png' });
        const settings = { ...PROJECT.settings, fileName: 'cat.png', imageFile };
        const newFile = (await reopen({ ...PROJECT, settings }))._unsafeUnwrap().settings.imageFile;
        expect(newFile?.type).toBe('image/png');
        expect(await newFile?.arrayBuffer()).toEqual(await imageFile.arrayBuffer());
    });

    it('should refuse a damaged file', async () => {
        const data = (await encodeProject(PROJECT))._unsafeUnwrap();
        expect(await decodeProject(new Uint8Array())).toEqual(err('damaged'));
        expect(await decodeProject(data.slice(0, -20))).toEqual(err('damaged'));
        const alteredData = data.slice();
        alteredData[60] = (alteredData[60] ?? 0) ^ 255;
        expect(await decodeProject(alteredData)).toEqual(err('damaged'));
    });

    it('should refuse cells that do not exist', async () => {
        const { pattern } = PROJECT;
        const stitchCodes = new Uint8Array(6).fill(200);
        expect(await reopen({ ...PROJECT, pattern: { ...pattern, stitchCodes } })).toEqual(err('damaged'));
        expect(await reopen({ ...PROJECT, pattern: { ...pattern, palette: [] } })).toEqual(err('damaged'));
        expect(await reopen({ ...PROJECT, pattern: { ...pattern, rows: 50 } })).toEqual(err('damaged'));
    });

    it('should refuse the files of other apps and of newer versions', () => {
        expect(parseHeader('hello')).toEqual(err('damaged'));
        expect(parseHeader('{"format":"other","version":1}')).toEqual(err('damaged'));
        expect(parseHeader('{"format":"stitchee","version":1}')).toEqual(err('damaged'));
        expect(parseHeader(`{"format":"stitchee","version":${String(FILE_VERSION + 1)}}`)).toEqual(err('tooRecent'));
    });
});
