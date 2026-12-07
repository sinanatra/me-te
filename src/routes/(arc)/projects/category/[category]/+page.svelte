<script lang="ts">
	import Meta from '$lib/components/Meta.svelte';
	let { data } = $props();
</script>

<Meta title={[data.category.name, 'Projects']} description={data.pages.about?.content} />

<h1 class="sr-only">Projects: {data.category.name}</h1>
