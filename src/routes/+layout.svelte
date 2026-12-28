<script lang="ts">
    import '../styles/app.css';
    import '../styles/native.css';
    import '../styles/fonts.css';
    import { ModeWatcher } from 'mode-watcher';
    import favicon from '$lib/assets/favicon.svg';

    const { children } = $props();
</script>

<svelte:head>
    <title>Stitchee</title>
    <link rel="icon" href={favicon} />
</svelte:head>

<ModeWatcher />

{@render children()}
