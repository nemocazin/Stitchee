import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

/**
 * @type {import('@sveltejs/kit').Config}
 */
const config = {
    kit: {
        adapter: adapter({
            pages: '.vite/renderer/main_window',
        }),
        paths: {
            relative: true,
        },
        // Exposed to the app as `version` in `$app/environment`.
        version: {
            name: pkg.version,
        },
    },
};

export default config;
