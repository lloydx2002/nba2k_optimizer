<script lang="ts">
	import type { AttributeId, BadgeCategory, BadgeDefinition, BadgeTier, Build, GameData } from '$lib/core/types';
	import { BADGE_TIER_COLORS, BADGE_TIER_LABELS } from '$lib/core/badgeUi';
	import { getPotentialBadges } from '$lib/core/rules';
	import BadgeCallout from './BadgeCallout.svelte';

	interface Props {
		build: Build;
		data: GameData;
	}

	let { build, data }: Props = $props();

	const earned = $derived(getPotentialBadges(data, build));

	const byCategory = $derived.by(() => {
		const groups = new Map<string, typeof earned>();
		for (const entry of earned) {
			const list = groups.get(entry.badge.category) ?? [];
			list.push(entry);
			groups.set(entry.badge.category, list);
		}
		return groups;
	});

	const categoryOrder: BadgeCategory[] = ['finishing', 'shooting', 'playmaking', 'defense', 'rebounding', 'general'];
	const sorted = $derived(
		categoryOrder
			.filter((c) => byCategory.has(c))
			.map((c) => ({ category: c, badges: byCategory.get(c)! }))
	);

	const TIER_ORDER: BadgeTier[] = ['bronze', 'silver', 'gold', 'hof', 'legend'];

	function nextTierReqs(badge: BadgeDefinition, currentTier: BadgeTier) {
		const idx = TIER_ORDER.indexOf(currentTier);
		if (idx >= TIER_ORDER.length - 1) return null;
		const next = TIER_ORDER[idx + 1];
		const reqs = badge.tiers[next];
		if (!reqs || Object.keys(reqs).length === 0) return null;
		return { tier: next, reqs };
	}

	// Attribute name tooltip
	let tooltipLabel = $state<string | null>(null);
	let tooltipStyle = $state('');

	// Badge info callout on pill click
	let activePillId = $state<string | null>(null);
	let pillCalloutStyle = $state('');
	let isPillPinned = $state(false);

	function onPillClick(e: MouseEvent, badgeId: string) {
		e.stopPropagation();
		if (activePillId === badgeId && !isPillPinned) {
			activePillId = null;
			return;
		}
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		pillCalloutStyle = `position:fixed;top:${rect.bottom + 6}px;left:${Math.min(rect.left, window.innerWidth - 296)}px;z-index:50;`;
		activePillId = badgeId;
		isPillPinned = false;
	}

	function showTooltip(e: MouseEvent, label: string) {
		const el = e.currentTarget as HTMLElement;
		const rect = el.getBoundingClientRect();
		tooltipLabel = label;
		tooltipStyle = `position:fixed;top:${rect.bottom + 5}px;left:${rect.left}px;z-index:60;`;
	}
	function hideTooltip() { tooltipLabel = null; }

	function attrShort(id: AttributeId): string {
		const label = data.attributes.find((a) => a.id === id)?.label ?? id;
		// Abbreviate: "Interior Defense" → "Int D", "Ball Handle" → "BH", "3PT Shot" → "3PT"
		const words = label.split(' ');
		if (words.length === 1) return words[0].slice(0, 4);
		if (words.length === 2) return words.map((w) => w[0]).join('');
		return words[0].slice(0, 3) + ' ' + words[1][0];
	}
</script>

<section class="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
	<div class="flex items-center justify-between">
		<h2 class="text-[10px] font-bold uppercase tracking-wider text-zinc-200">Earned Badges</h2>
		<span class="text-[10px] text-zinc-600">{earned.length} badges</span>
	</div>

	{#if earned.length === 0}
		<p class="mt-2 text-xs text-zinc-600">Raise attribute levels to earn badges.</p>
	{:else}
		<div class="mt-3 space-y-3">
			{#each sorted as { category, badges }}
				<div>
					<h3 class="mb-1.5 text-[9px] font-semibold uppercase tracking-widest text-zinc-600">
						{category}
					</h3>
					<div class="flex flex-wrap gap-1.5">
						{#each badges as { badge, tier }}
							{@const next = nextTierReqs(badge, tier!)}
							{@const tierColor = BADGE_TIER_COLORS[tier!]}
							<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
							<div
								class="flex cursor-pointer flex-col rounded px-1.5 py-1 transition-opacity hover:opacity-90
									{activePillId === badge.id ? 'ring-1 ring-indigo-500/60' : ''}"
								style="background:{tierColor}18; border:1px solid {tierColor}40;"
								onclick={(e) => onPillClick(e, badge.id)}
							>
								<!-- Badge name + current tier -->
								<div class="flex items-center gap-1">
									<span class="h-1.5 w-1.5 shrink-0 rounded-full" style="background:{tierColor};"></span>
									<span class="text-[10px] font-medium text-zinc-200">{badge.label}</span>
									<span class="text-[9px] font-semibold" style="color:{tierColor}">{BADGE_TIER_LABELS[tier!]}</span>
								</div>

								<!-- Next tier requirements -->
								{#if next}
									<div class="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0">
										<span class="text-[8px] text-zinc-600">
											→ {BADGE_TIER_LABELS[next.tier]}:
										</span>
										{#each Object.entries(next.reqs) as [attrId, needed]}
											{@const current = build.attributes[attrId] ?? 0}
											{@const met = current >= (needed as number)}
											{@const fullLabel = data.attributes.find((a) => a.id === attrId)?.label ?? attrId}
											<!-- svelte-ignore a11y_mouse_events_have_key_events -->
											<span
												class="cursor-help text-[8px] font-medium {met ? 'text-emerald-400' : 'text-red-400'}"
												onmouseenter={(e) => showTooltip(e, fullLabel)}
												onmouseleave={hideTooltip}
											>
												{attrShort(attrId)} {needed}({current})
											</span>
										{/each}
									</div>
								{:else}
									<div class="mt-0.5 text-[8px] text-zinc-600">Max tier</div>
								{/if}
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>

{#if tooltipLabel}
	<div style={tooltipStyle} class="pointer-events-none rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 shadow-xl shadow-black/60">
		<span class="text-xs font-semibold text-zinc-100">{tooltipLabel}</span>
	</div>
{/if}

{#if activePillId}
	{@const badge = data.badges.find((b) => b.id === activePillId)}
	{#if badge}
		<BadgeCallout
			{badge}
			{build}
			{data}
			isPinned={isPillPinned}
			style={pillCalloutStyle}
			onDismiss={() => (activePillId = null)}
			onPin={() => (isPillPinned = true)}
			onUnpin={() => { isPillPinned = false; activePillId = null; }}
		/>
	{/if}
{/if}
