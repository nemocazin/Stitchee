import { app } from 'electron';

/** Logs the errors that nothing else handles, in the app and in its pages. What happens next does not change. */
export function watchErrors(): void {
    process.on('uncaughtExceptionMonitor', error => {
        console.error('Unexpected error.', error);
    });
    process.on('unhandledRejection', reason => {
        console.error('Unexpected error in a promise.', reason);
    });

    app.on('render-process-gone', (_event, _contents, details) => {
        console.error('The page has crashed.', details);
    });
    app.on('child-process-gone', (_event, details) => {
        console.error('A process of the app has crashed.', details);
    });

    // The errors of a page are only written in its own console.
    app.on('web-contents-created', (_event, contents) => {
        contents.on('console-message', ({ level, lineNumber, message, sourceId }) => {
            if (level === 'error') {
                console.error('Error in the page.', message, `${sourceId}:${lineNumber}`);
            }
        });
    });
}
