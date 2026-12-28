# Stitchee

[![codecov](https://codecov.io/gh/nemocazin/Stitchee/graph/badge.svg?token=FtIrPhupAF)](https://codecov.io/gh/nemocazin/Stitchee)

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) + [Svelte](https://marketplace.visualstudio.com/items?itemName=svelte.svelte-vscode)

## Project Structure

```
electron/              Main process and preload script
src/
  routes/              Pages
  styles/              Theme and global styles
  lib/
    image/             Loading of the imported images
    pattern/           Creation and drawing of the patterns, without any UI
    components/
      sidebar/         Left column: import and settings
      editor/          Center: toolbar and canvas
      colors/          Right column: colors of the pattern
      ui/              shadcn-svelte components, managed by its CLI
```

Components are named in `PascalCase` and other files in `camelCase`, with their tests in a `__test__` subfolder. The files of `ui/` keep the `kebab-case` of shadcn-svelte.

## Project Setup

### Install

```bash
npm install
```

### Development

```bash
npm run start
```

### Build

```bash
# For Windows (64-bit, 32-bit)
npm run make:windows
npm run make:windows:ia32

# For Linux (64-bit, 32-bit ARM)
npm run make:linux
npm run make:linux:armv7l
```

> Electron 44 dropped 32-bit platforms, so the `ia32` and `armv7l` builds use Electron 43 (see `forge.config.ts`).

### Release

Push a tag containing the version: the installers of every platform are built, launched, then attached to a GitHub release.

```bash
git tag v1.2.3
git push origin v1.2.3
```

### Test

```bash
npx playwright install
```

```bash
npm run test
```
