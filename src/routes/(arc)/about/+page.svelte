<script lang="ts">
	import Meta from '$lib/components/Meta.svelte';

	let { data } = $props();
</script>

<Meta title={[data.page.title]} description={data.page.content} />
