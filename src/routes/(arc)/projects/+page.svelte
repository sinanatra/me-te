<script lang="ts">
	import Meta from '$lib/components/Meta.svelte';

	let { data } = $props();
</script>

<Meta title={['Projects']} description={data.pages.about?.content} />

<h1 class="sr-only">Projects</h1>
