import log from 'electron-log/main';

export const pingService = {
    ping(): { message: 'pong' } {
        log.debug('User pinged the app');
        return { message: 'pong' };
    },
};
