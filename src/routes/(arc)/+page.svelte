<script lang="ts">
	import Meta from '$lib/components/Meta.svelte';

	let { data } = $props();
</script>

<Meta description={data.pages.about?.content} />

<h1 class="sr-only">MeTe</h1>
