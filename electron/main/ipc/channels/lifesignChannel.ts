import { createIpcChannelMainToRenderer } from '../lib/channel';

export type LifesignChannelName = 'lifesign';

export type LifesignPayload = {
    lifesign: 'ok';
};

export const lifesignChannel = createIpcChannelMainToRenderer<LifesignChannelName, LifesignPayload>('lifesign');
