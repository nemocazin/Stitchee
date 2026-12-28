import { paraglideVitePlugin } from '@inlang/paraglide-js';
import devtoolsJson from 'vite-plugin-devtools-json';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { sveltekit } from '@sveltejs/kit/vite';

// https://vitejs.dev/config
export default defineConfig({
    plugins: [
        tailwindcss(),
        sveltekit(),
        devtoolsJson(),
        paraglideVitePlugin({
            project: './project.inlang',
            outdir: './src/lib/generated/paraglide',
        }),
    ],
    test: {
        expect: { requireAssertions: true },
        projects: [
            {
                extends: './vite.config.ts',
                // Icons are not bundled in advance, so that a new one does not cause a reload either.
                optimizeDeps: { entries: ['src/**/*.{svelte,ts}'], exclude: ['@lucide/svelte'] },
                test: {
                    name: 'renderer',
                    browser: {
                        enabled: true,
                        provider: playwright(),
                        instances: [
                            {
                                browser: 'chromium',
                                headless: true,
                            },
                        ],
                    },
                    include: ['src/**/*.{test,spec}.{js,ts}'],
                    exclude: ['src/lib/server/**'],
                },
            },
            {
                extends: './vite.main.config.ts',
                test: {
                    name: 'main',
                    environment: 'node',
                    include: ['electron/**/*.{test,spec}.{js,ts}'],
                },
            },
        ],
    },
    build: {
        sourcemap: false,
    },
});
