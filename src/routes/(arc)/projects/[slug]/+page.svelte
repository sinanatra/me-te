<script lang="ts">
	import Meta from '$lib/components/Meta.svelte';

	let { data } = $props();
</script>

<Meta
	title={[data.project.title]}
	description={data.project.excerpt}
	image={data.project.cover}
	type="article"
/>
