<script lang="ts">
    import AppSidebar from '$lib/components/app-sidebar.svelte';
    import ColorPanel from '$lib/components/color-panel.svelte';
    import PatternEditor from '$lib/components/pattern-editor.svelte';
    import type { PatternShape } from '$lib/pattern';
    import { samplePattern } from '$lib/sample-pattern';

    let resolution = $state(50);
    let shape = $state<PatternShape>('square');
</script>

<div class="grid h-screen grid-cols-[20rem_minmax(0,1fr)_20rem] grid-rows-[minmax(0,1fr)]">
    <AppSidebar bind:resolution bind:shape />
    <PatternEditor pattern={samplePattern} {shape} />
    <ColorPanel pattern={samplePattern} />
</div>
