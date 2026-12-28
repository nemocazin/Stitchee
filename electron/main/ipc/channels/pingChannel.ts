import { createIpcChannelBidirectional } from '../lib/channel';
import { pingService } from '../services/pingService';

export type PingChannelName = 'ping';

export type PingRequest = {
    message: 'ping';
};

export type PingResponse = {
    message: 'pong';
};

export const pingChannel = createIpcChannelBidirectional<PingChannelName, PingRequest, PingResponse>(
    'ping',
    (_event, _request: PingRequest): PingResponse => {
        return pingService.ping();
    },
);
