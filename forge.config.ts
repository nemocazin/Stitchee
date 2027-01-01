import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerRpm } from '@electron-forge/maker-rpm';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import pkg from './package.json';

const APP_NAME = pkg.productName ?? pkg.name;
const APP_VERSION = pkg.version;

// Icon of the app. The packager adds the extension of the platform: .ico on Windows, .icns on macOS.
const ICON_PATH = path.join(import.meta.dirname, 'electron/icons/icon');

// List of locales to keep in the packaged app
const locales = ['en-US', 'fr'];

// Electron 44 dropped Windows 32-bit (ia32) and Linux 32-bit ARM (armv7l): these targets have to stay on Electron 43,
// the last major version that supports them. Every other target uses the version set in package.json.
const ELECTRON_VERSION_32_BIT = '43.10.1';
const ARCHS_32_BIT = ['ia32', 'armv7l'];

// Forge does not give the target architecture to the hook that sets the Electron version, so read it from the CLI.
const { values: cliArgs } = parseArgs({ options: { arch: { type: 'string', short: 'a' } }, strict: false });
const targetArchs = String(cliArgs.arch ?? process.arch).split(',');
const is32Bit = targetArchs.some(arch => ARCHS_32_BIT.includes(arch));

if (is32Bit && targetArchs.length > 1) {
    throw new Error('32-bit architectures use another version of Electron: build them one at a time.');
}

const config: ForgeConfig = {
    packagerConfig: {
        asar: true,
        name: `${APP_NAME}-v${APP_VERSION}`,
        executableName: APP_NAME,
        icon: ICON_PATH,
        afterExtract: [
            (extractPath, electronVersion, platform, arch, done) => {
                // Prune unused locales
                const localesPath = path.join(extractPath, 'locales');
                if (fs.existsSync(localesPath)) {
                    const files = fs.readdirSync(localesPath);
                    for (const file of files) {
                        const locale = path.basename(file, '.pak');
                        if (!locales.includes(locale)) {
                            fs.rmSync(path.join(localesPath, file));
                        }
                    }
                }

                done();
            },
        ],
    },
    rebuildConfig: {},
    hooks: {
        readPackageJson: async (_forgeConfig, packageJson) => {
            if (is32Bit) {
                packageJson['devDependencies'].electron = ELECTRON_VERSION_32_BIT;
            }
            return packageJson;
        },
    },
    makers: [
        // The architecture is part of the name so that both installers can be attached to the same release.
        new MakerSquirrel(arch => ({
            setupExe: `${APP_NAME}-${APP_VERSION}-win32-${arch}-setup.exe`,
            setupIcon: `${ICON_PATH}.ico`,
        })),
        new MakerZIP({}, ['darwin']),
        // RPM-based distributions no longer support 32-bit ARM.
        ...(is32Bit ? [] : [new MakerRpm({ options: { icon: `${ICON_PATH}.png` } })]),
        new MakerDeb({
            options: {
                icon: `${ICON_PATH}.png`,
                // @ts-expect-error - 'compression' is supported by electron-installer-debian but missing from Forge types
                compression: 'xz', // Stronger compression than the default 'zstd'
            },
        }),
    ],
    plugins: [
        new VitePlugin({
            // `build` can specify multiple entry builds, which can be Main process, Preload scripts, Worker process, etc.
            // If you are familiar with Vite configuration, it will look really familiar.
            build: [
                {
                    // `entry` is just an alias for `build.lib.entry` in the corresponding file of `config`.
                    entry: 'electron/main/main.ts',
                    config: 'vite.main.config.ts',
                    target: 'main',
                },
                {
                    entry: 'electron/preload/preload.ts',
                    config: 'vite.preload.config.ts',
                    target: 'preload',
                },
            ],
            renderer: [
                {
                    name: 'main_window',
                    config: 'vite.config.ts',
                },
            ],
        }),
        // Fuses are used to enable/disable various Electron functionality
        // at package time, before code signing the application
        new FusesPlugin({
            version: FuseVersion.V1,
            [FuseV1Options.RunAsNode]: false,
            [FuseV1Options.EnableCookieEncryption]: true,
            [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
            [FuseV1Options.EnableNodeCliInspectArguments]: false,
            [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
            [FuseV1Options.OnlyLoadAppFromAsar]: true,
        }),
    ],
};

export default config;
