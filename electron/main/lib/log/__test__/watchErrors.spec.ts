import { EventEmitter } from 'node:events';
import { app } from 'electron';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchErrors } from '../watchErrors';

vi.mock('electron', async () => {
    const events = await import('node:events');
    return { app: new events.EventEmitter() };
});

describe('watchErrors', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should log the errors of the page, and its crash', () => {
        vi.spyOn(process, 'on').mockReturnThis();
        const error = vi.spyOn(console, 'error').mockReturnValue();
        const contents = new EventEmitter();
        watchErrors();
        app.emit('web-contents-created', {}, contents);

        contents.emit('console-message', { level: 'info', message: 'Hello' });
        expect(error).not.toHaveBeenCalled();
        contents.emit('console-message', { level: 'error', lineNumber: 3, message: 'Oops', sourceId: 'app.js' });
        expect(error).toHaveBeenLastCalledWith('Error in the page.', 'Oops', 'app.js:3');
        app.emit('render-process-gone', {}, contents, { reason: 'oom' });
        expect(error).toHaveBeenLastCalledWith('The page has crashed.', { reason: 'oom' });
    });
});
