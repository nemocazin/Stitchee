import { createIpcChannelMainToRenderer } from '../lib/channel';

export type WindowCloseChannelName = 'window:close';

/** Nothing else is needed than the message itself. */
export type WindowClosePayload = undefined;

/** Tells the page that the user closes the window, and does not reload it. */
export const windowCloseChannel = createIpcChannelMainToRenderer<WindowCloseChannelName, WindowClosePayload>(
    'window:close',
);
