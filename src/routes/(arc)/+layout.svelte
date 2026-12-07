<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { lookAt, randomLookIndex } from '$lib/arc';
	import ArcCarousel from '$lib/components/ArcCarousel.svelte';
	import CategoryNav from '$lib/components/CategoryNav.svelte';
	import PageDetail from '$lib/components/PageDetail.svelte';
	import ProjectDetail from '$lib/components/ProjectDetail.svelte';
	import { nav } from '$lib/nav.svelte';
	import type { Page, Project } from '$lib/wp';

	let { data, children } = $props();

	let lookIndex = $state(randomLookIndex());
	const look = $derived(lookAt(lookIndex));

	let order = $state<string[] | null>(null);

	function shuffle() {
		lookIndex = randomLookIndex(lookIndex);
		const slugs = data.projects.map((p) => p.slug);
		for (let i = slugs.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[slugs[i], slugs[j]] = [slugs[j], slugs[i]];
		}
		order = slugs;
	}

	const ordered = $derived.by(() => {
		if (!order) return data.projects;
		const rank = new Map(order.map((slug, i) => [slug, i]));
		return data.projects.toSorted((a, b) => (rank.get(a.slug) ?? 0) - (rank.get(b.slug) ?? 0));
	});

	const slug = $derived(page.params.slug ?? null);
	const sitePage = $derived((page.data.page as Page | undefined) ?? null);
	const open = $derived(!!slug || !!sitePage);
	let category = $state<string | null>(null);
	let shown = $state<{ project: Project } | { page: Page } | null>(null);

	$effect(() => {
		if (slug) {
			const project = data.projects.find((p) => p.slug === slug);
			if (project) shown = { project };
			return;
		}
		if (sitePage) {
			shown = { page: sitePage };
			return;
		}
		category = page.params.category ?? null;
		nav.list = page.url.pathname;
	});

	const projects = $derived(
		category ? ordered.filter((p) => p.categories.includes(category!)) : ordered
	);

	const shownProject = $derived(shown && 'project' in shown ? shown.project : null);

	const close = () => goto(nav.list, { noScroll: true, keepFocus: true });

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) close();
	}
</script>

<svelte:window {onkeydown} />

<ArcCarousel
	{projects}
	options={look}
	current={slug}
	{open}
	onnavigate={(p) => goto(resolve(`/projects/${p.slug}`), { replaceState: true, noScroll: true, keepFocus: true })}
	onclose={close}
>
	{#if shown && 'page' in shown}
		<PageDetail page={shown.page} closeHref={nav.list} />
	{:else if shownProject}
		<ProjectDetail project={shownProject} closeHref={nav.list} />
	{/if}
</ArcCarousel>
{#if !open}
	<CategoryNav categories={data.categories} />
{/if}
<button
	type="button"
	class="fixed top-(--pad) right-(--pad) z-2000 flex h-(--bar) cursor-pointer items-center leading-none"
	onclick={shuffle}>Shuffle</button
>
{@render children()}
