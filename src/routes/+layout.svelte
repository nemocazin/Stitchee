<script lang="ts">
    import '../styles/app.css';
    import '../styles/native.css';
    import '../styles/fonts.css';
    import { ModeWatcher } from 'mode-watcher';
    import logo from '$lib/assets/logo.svg';

    const { children } = $props();
</script>

<svelte:head>
    <title>Stitchee</title>
    <link rel="icon" href={logo} />
</svelte:head>

<ModeWatcher />

{@render children()}
