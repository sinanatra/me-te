<script lang="ts">
	import { page } from '$app/state';
	import { LOGO, SITE } from '$lib/config';
	import { plain, summary } from '$lib/text';
	import type { Image } from '$lib/wp';

	let {
		title = [],
		description = '',
		image = null,
		type = 'website',
		index = true
	}: {
		title?: string[];
		description?: string;
		image?: Image | null;
		type?: 'website' | 'article';
		index?: boolean;
	} = $props();

	const name = 'MeTe';
	const full = $derived([...title.map((t) => plain(t).trim()), name].join(' · '));
	const text = $derived(summary(description));
	const url = $derived(SITE + page.url.pathname);
	const share = $derived(
		image
			? { src: image.src, width: image.width, height: image.height, alt: plain(image.alt).trim() }
			: { src: SITE + LOGO, width: 768, height: 432, alt: name }
	);
</script>

<svelte:head>
	<title>{full}</title>
	{#if text}<meta name="description" content={text} />{/if}
	{#if !index}<meta name="robots" content="noindex" />{/if}
	<link rel="canonical" href={url} />
	<meta name="theme-color" content="#ffffff" />
	<meta property="og:site_name" content={name} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={full} />
	{#if text}<meta property="og:description" content={text} />{/if}
	<meta property="og:url" content={url} />
	<meta property="og:image" content={share.src} />
	{#if share.width && share.height}
		<meta property="og:image:width" content={String(share.width)} />
		<meta property="og:image:height" content={String(share.height)} />
	{/if}
	<meta property="og:image:alt" content={share.alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={full} />
	{#if text}<meta name="twitter:description" content={text} />{/if}
	<meta name="twitter:image" content={share.src} />
</svelte:head>
