import { defineConfig } from '@playwright/test';

export default defineConfig({
    webServer: {
        command: 'npm run sveltekit:build && npm run sveltekit:preview',
        port: 4173,
    },
    testDir: 'e2e',
});
