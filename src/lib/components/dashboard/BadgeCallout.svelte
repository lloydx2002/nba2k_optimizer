<script lang="ts">
	import type { AttributeId, BadgeDefinition, BadgeTier, Build, GameData } from '$lib/core/types';
	import { BADGE_TIER_COLORS, BADGE_TIER_LABELS } from '$lib/core/badgeUi';

	interface Props {
		badge: BadgeDefinition;
		build: Build;
		data: GameData;
		isPinned: boolean;
		style?: string;
		onDismiss: () => void;
		onPin: () => void;
		onUnpin: () => void;
	}

	let { badge, build, data, isPinned, style = '', onDismiss, onPin, onUnpin }: Props = $props();

	const tierOrder: BadgeTier[] = ['bronze', 'silver', 'gold', 'hof', 'legend'];

	// Collect all unique attribute IDs across all tiers
	const attrIds = $derived.by((): AttributeId[] => {
		const seen = new Set<AttributeId>();
		for (const tier of tierOrder) {
			for (const id of Object.keys(badge.tiers[tier] ?? {})) seen.add(id);
		}
		return [...seen];
	});

	function attrLabel(id: AttributeId): string {
		return data.attributes.find((a) => a.id === id)?.label ?? id;
	}

	function getReq(tier: BadgeTier, attrId: AttributeId): number | null {
		return badge.tiers[tier]?.[attrId] ?? null;
	}

	function shortfall(attrId: AttributeId, needed: number): number {
		return needed - (build.attributes[attrId] ?? 0);
	}

	const logicNote = $derived(badge.requirementLogic === 'OR' ? ' (any one attr)' : '');
</script>

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div
	{style}
	class="w-72 rounded-lg border border-zinc-700 bg-zinc-900 p-3 shadow-2xl shadow-black/60"
	onclick={(e) => e.stopPropagation()}
>
	<div class="mb-2 flex items-center justify-between gap-2">
		<div>
			<span class="text-xs font-bold text-zinc-100">{badge.label}</span>
			{#if logicNote}
				<span class="ml-1 text-[9px] text-zinc-500">{logicNote}</span>
			{/if}
		</div>
		<div class="flex shrink-0 items-center gap-1">
			<button
				class="rounded px-1.5 py-0.5 text-[10px] transition-colors
					{isPinned ? 'bg-indigo-800/60 text-indigo-300' : 'text-zinc-500 hover:text-indigo-400'}"
				onclick={isPinned ? onUnpin : onPin}
				title={isPinned ? 'Unpin' : 'Pin open'}
			>
				<span style={isPinned ? 'display:inline-block;transform:rotate(45deg)' : ''}>📌</span>
				{isPinned ? 'Pinned' : 'Pin'}
			</button>
			{#if !isPinned}
				<button class="text-zinc-600 hover:text-zinc-300" onclick={onDismiss}>✕</button>
			{/if}
		</div>
	</div>

	{#if badge.description}
		<p class="mb-2 text-[10px] leading-relaxed text-zinc-200">{badge.description}</p>
	{/if}

	<table class="w-full text-[10px]">
		<thead>
			<tr>
				<th class="pb-1 text-left font-medium text-zinc-600">Tier</th>
				{#each attrIds as id}
					<th class="pb-1 text-left font-medium text-zinc-600">{attrLabel(id)}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each tierOrder as tier}
				<tr class="border-t border-zinc-800">
					<td class="py-1 font-bold" style="color:{BADGE_TIER_COLORS[tier]}">{BADGE_TIER_LABELS[tier]}</td>
					{#each attrIds as attrId}
						{@const req = getReq(tier, attrId)}
						{#if req !== null}
							{@const current = build.attributes[attrId] ?? 0}
							{@const met = current >= req}
							<td class="py-1 font-medium {met ? 'text-emerald-400' : 'text-red-400'}">
								{req} <span>({current})</span>
							</td>
						{:else}
							<td class="py-1 text-zinc-700">—</td>
						{/if}
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>

	{#if badge.heightMin || badge.heightMax}
		<p class="mt-2 text-[9px] text-zinc-600">
			Height: {badge.heightMin ? `≥ ${Math.floor(badge.heightMin / 12)}'${badge.heightMin % 12}"` : ''}
			{badge.heightMax ? `≤ ${Math.floor(badge.heightMax / 12)}'${badge.heightMax % 12}"` : ''}
		</p>
	{/if}
</div>
