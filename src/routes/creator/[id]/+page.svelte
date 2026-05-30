<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { nanoid } from 'nanoid';
	import { gameData } from '$lib/core/gameData';
	import { estimateOvr, getAttributePointsSpent } from '$lib/core/rules';
	import { decodeBuild, encodeBuild } from '$lib/core/share';
	import type { AttributeId, Build } from '$lib/core/types';
	import { addBuild, builds, upsertBuild } from '$lib/stores/buildStore.svelte';

	import TopBar from '$lib/components/dashboard/TopBar.svelte';
	import AttributeCard from '$lib/components/dashboard/AttributeCard.svelte';
	import BadgeCallout from '$lib/components/dashboard/BadgeCallout.svelte';
	import EquippedBadges from '$lib/components/dashboard/EquippedBadges.svelte';
	import SummaryStrip from '$lib/components/dashboard/SummaryStrip.svelte';

	// builds is module-level $state — directly reactive, no $ prefix or subscription needed
	const build = $derived(builds.find((b) => b.id === $page.params.id));

	// Active (single, non-pinned) callout
	let activeBadgeId = $state<string | null>(null);
	let activeCalloutStyle = $state('');

	// Pinned callouts: badge id → fixed-position style string
	let pinnedCallouts = $state(new Map<string, string>());

	let shareNotice = $state('');
	let pendingSharedBuild = $state<Build | null>(null);
	let shareDecodeFailed = $state(false);
	let parsedShare = false;

	if (browser && !parsedShare) {
		parsedShare = true;
		const rawShare = new URLSearchParams(window.location.search).get('share');
		if (rawShare) {
			const imported = decodeBuild(rawShare);
			if (!imported) shareDecodeFailed = true;
			else pendingSharedBuild = imported;
		}
	}

	function update(mutator: (draft: Build) => void) {
		if (!build) return;
		// $state.snapshot produces a plain deep copy from the reactive proxy — safer than structuredClone
		const next = $state.snapshot(build) as Build;
		mutator(next);
		next.meta.updatedAt = new Date().toISOString();
		upsertBuild(next);
	}

	// Badge icon fires this with its computed fixed-position style
	function onBadgeActivate(badgeId: string | null, style: string) {
		activeBadgeId = badgeId;
		activeCalloutStyle = style;
	}

	function onBadgePin(badgeId: string) {
		// Snapshot the current style for this badge then move it to pinned
		pinnedCallouts = new Map([...pinnedCallouts, [badgeId, activeCalloutStyle]]);
		activeBadgeId = null;
		activeCalloutStyle = '';
	}

	function onBadgeUnpin(badgeId: string) {
		const next = new Map(pinnedCallouts);
		next.delete(badgeId);
		pinnedCallouts = next;
	}

	// Dismiss non-pinned active callout on outside click
	function handleWindowClick() {
		if (activeBadgeId) {
			activeBadgeId = null;
			activeCalloutStyle = '';
		}
	}

	const pinnedBadgeIds = $derived(new Set(pinnedCallouts.keys()));

	// Which attribute columns to highlight when a callout is open
	const highlightedAttributes = $derived.by((): Set<AttributeId> => {
		const id = activeBadgeId ?? [...pinnedCallouts.keys()][0] ?? null;
		if (!id) return new Set();
		const badge = gameData.badges.find((b) => b.id === id);
		if (!badge) return new Set();
		const attrIds = new Set<AttributeId>();
		for (const reqs of Object.values(badge.tiers)) {
			for (const attrId of Object.keys(reqs ?? {})) attrIds.add(attrId);
		}
		return attrIds;
	});

	async function copyShareLink() {
		if (!build || !browser) return;
		const url = new URL(window.location.href);
		url.searchParams.set('share', encodeBuild(build));
		await navigator.clipboard.writeText(url.toString());
		shareNotice = 'Share link copied!';
		setTimeout(() => (shareNotice = ''), 3000);
	}

	async function cloneSharedBuild() {
		if (!pendingSharedBuild) return;
		const now = new Date().toISOString();
		const cloned: Build = {
			...structuredClone(pendingSharedBuild),
			id: nanoid(),
			meta: { ...pendingSharedBuild.meta, name: `${pendingSharedBuild.meta.name} (Copy)`, createdAt: now, updatedAt: now }
		};
		addBuild(cloned);
		pendingSharedBuild = null;
		await goto(`/creator/${cloned.id}`);
	}

	function applySharedBuildToCurrent() {
		if (!pendingSharedBuild || !build) return;
		const now = new Date().toISOString();
		upsertBuild({ ...structuredClone(pendingSharedBuild), id: build.id, meta: { ...pendingSharedBuild.meta, createdAt: build.meta.createdAt, updatedAt: now } });
		pendingSharedBuild = null;
	}

	const groupedAttributes = $derived.by(() => {
		const groups = new Map<string, typeof gameData.attributes>();
		for (const attr of gameData.attributes) {
			const list = groups.get(attr.category) ?? [];
			list.push(attr);
			groups.set(attr.category, list);
		}
		return groups;
	});

	let attrPointsSpent = $derived(build ? getAttributePointsSpent(gameData, build) : 0);
	let ovr = $derived(build ? estimateOvr(gameData, build) : 0);
</script>

<svelte:window onclick={handleWindowClick} />

{#if !build}
	<main class="mx-auto max-w-3xl p-4">
		<a class="text-sm text-zinc-500 underline" href="/">← Back</a>
		<h1 class="mt-4 text-xl font-semibold text-zinc-100">Build not found</h1>
	</main>
{:else}
	<div class="min-h-screen bg-zinc-950">

		<TopBar
			{build}
			data={gameData}
			attributePointsSpent={attrPointsSpent}
			{ovr}
			{update}
		/>

		<main class="mx-auto max-w-7xl px-4 pb-20 pt-4">
			<a class="text-sm text-zinc-600 hover:text-zinc-400 underline" href="/">← Library</a>

			{#if shareNotice}
				<p class="mt-3 rounded bg-emerald-950 px-3 py-2 text-sm text-emerald-400">{shareNotice}</p>
			{/if}
			{#if shareDecodeFailed}
				<p class="mt-3 rounded bg-red-950 px-3 py-2 text-sm text-red-400">Invalid share link.</p>
			{/if}

			{#if pendingSharedBuild}
				<section class="mt-3 rounded border border-blue-900 bg-blue-950/50 p-3">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<p class="text-sm text-blue-300">Shared build: <strong>{pendingSharedBuild.meta.name}</strong></p>
						<div class="flex gap-2">
							<button class="rounded border border-blue-800 px-3 py-2 text-sm text-blue-300 hover:border-blue-600" onclick={applySharedBuildToCurrent}>Apply to current</button>
							<button class="rounded bg-blue-700 px-3 py-2 text-sm text-white hover:bg-blue-600" onclick={cloneSharedBuild}>Clone as new slot</button>
						</div>
					</div>
				</section>
			{/if}

			<!-- Attribute categories -->
			{#each [...groupedAttributes.entries()] as [category, attrs]}
				<section class="mt-3">
					<h2 class="mb-1.5 text-[9px] font-bold uppercase tracking-widest text-violet-500">{category}</h2>
					<div class="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
						{#each attrs as attr (attr.id)}
							<AttributeCard
								{attr}
								{build}
								data={gameData}
								isHighlighted={highlightedAttributes.has(attr.id)}
								{activeBadgeId}
								{pinnedBadgeIds}
								onBadgeActivate={onBadgeActivate}
								onBadgePin={onBadgePin}
								onBadgeUnpin={onBadgeUnpin}
								{update}
							/>
						{/each}
					</div>
				</section>
			{/each}

			<div class="mt-8">
				<EquippedBadges {build} data={gameData} />
			</div>

			<p class="mt-6 text-center text-[10px] text-zinc-700">
				Unofficial fan tool · not affiliated with 2K or the NBA
			</p>
		</main>

		<!-- Callouts rendered at page level (one per badge, no duplicates) -->
		{#if activeBadgeId && build}
			{@const badge = gameData.badges.find((b) => b.id === activeBadgeId)}
			{#if badge}
				<BadgeCallout
					{badge}
					{build}
					data={gameData}
					isPinned={false}
					style={activeCalloutStyle}
					onDismiss={() => onBadgeActivate(null, '')}
					onPin={() => onBadgePin(activeBadgeId!)}
					onUnpin={() => {}}
				/>
			{/if}
		{/if}

		{#each [...pinnedCallouts.entries()] as [badgeId, style]}
			{@const badge = gameData.badges.find((b) => b.id === badgeId)}
			{#if badge && build}
				<BadgeCallout
					{badge}
					{build}
					data={gameData}
					isPinned={true}
					{style}
					onDismiss={() => {}}
					onPin={() => {}}
					onUnpin={() => onBadgeUnpin(badgeId)}
				/>
			{/if}
		{/each}

		<SummaryStrip
			{build}
			data={gameData}
			{ovr}
			onCopyShare={copyShareLink}
			{update}
		/>

	</div>
{/if}
