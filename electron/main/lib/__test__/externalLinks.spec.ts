import { BrowserWindow } from 'electron';
import { describe, expect, it, vi } from 'vitest';
import { openLinksInBrowser } from '../externalLinks';

const { openExternal, setWindowOpenHandler } = vi.hoisted(() => ({
    openExternal: vi.fn(),
    setWindowOpenHandler: vi.fn<(handler: (details: { url: string }) => { action: string }) => void>(),
}));

vi.mock('electron', () => ({
    BrowserWindow: class {
        webContents = { setWindowOpenHandler };
    },
    shell: { openExternal },
}));

describe('openLinksInBrowser', () => {
    it('should only open websites, and never a new window', () => {
        openLinksInBrowser(new BrowserWindow());
        const handler = setWindowOpenHandler.mock.calls[0]?.[0];

        expect(handler?.({ url: 'https://github.com/' })).toEqual({ action: 'deny' });
        expect(handler?.({ url: 'file:///C:/Windows/notepad.exe' })).toEqual({ action: 'deny' });
        expect(openExternal.mock.calls).toEqual([['https://github.com/']]);
    });
});
