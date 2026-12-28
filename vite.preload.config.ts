import { defineConfig } from 'vite';

// https://vitejs.dev/config
export default defineConfig({
    build: {
        outDir: '.vite/build',
        lib: {
            formats: ['cjs'],
            entry: 'electron/preload/preload.ts',
            fileName: 'preload',
        },
    },
});
